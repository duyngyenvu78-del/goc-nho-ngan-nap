import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react'
import type { EngineHandle, EngineProps, RuleStage } from '../../types/game'
import { sound } from '../../audio/soundEngine'
import { ItemSprite } from '../ItemSprite'
import { LockTick, Spotlight, pushHist, trackPointer, useAutoSave } from './shared'
import { mulberry32, shuffled } from '../../rng'

export const RuleEngine = forwardRef<EngineHandle, EngineProps<RuleStage>>(function RuleEngine(props, ref) {
  const { stage, toLocal, scale, onProgress, onDone, onAction, locked, initial, onState } = props
  const items = stage.items, n = items.length
  const isGroups = stage.mode === 'groups'

  const L = useMemo(() => {
    const rowsDef: { count: number; cat?: string; icon?: string }[] = isGroups
      ? stage.groups!.map((g) => ({ count: items.filter((i) => i.cat === g.cat).length, cat: g.cat, icon: g.icon }))
      : stage.rows!.map((c) => ({ count: c }))
    const maxRow = Math.max(...rowsDef.map((r) => r.count))
    const availW = isGroups ? 282 : 330
    const cs = Math.min(76, Math.floor(availW / maxRow))
    const gap = 34
    const k = rowsDef.length <= 2 ? 2.0 : rowsDef.length === 3 ? 1.45 : 1.15
    const rowH = Math.min(Math.round(cs * 1.32 * k), 160, Math.floor((500 + gap) / rowsDef.length - gap))
    const total = rowsDef.length * (rowH + gap) - gap
    const y0 = Math.max(24, (520 - total) / 2)
    const slots: { x: number; y: number; cat?: string; row: number }[] = []
    const shelves: { x: number; y: number; w: number; icon?: string }[] = []
    rowsDef.forEach((r, ri) => {
      const left = isGroups ? 62 + (availW - r.count * cs) / 2 : (360 - r.count * cs) / 2
      const top = y0 + ri * (rowH + gap)
      for (let k = 0; k < r.count; k++) slots.push({ x: left + (k + 0.5) * cs, y: top + rowH / 2, cat: r.cat, row: ri })
      shelves.push({ x: left - 8, y: top + rowH - 2, w: r.count * cs + 16, icon: r.icon })
    })
    const maxS = Math.max(1, ...items.map((i) => i.s ?? 1))
    return { cs, rowH, slots, shelves, maxS }
  }, [stage, items, isGroups])

  const target = useMemo(() => [...items.keys()].sort((a, b) => (items[a].v ?? 0) - (items[b].v ?? 0)), [items])

  const initArr = () => {
    const rnd = mulberry32(n * 31 + (items[0].v ?? 3) + stage.mode.length)
    let arr = shuffled([...items.keys()], rnd)
    const solved = (a: number[]) => check(a) === n
    let guard = 0
    while (solved(arr) && guard++ < 10) arr = shuffled(arr, rnd)
    return arr
  }
  // number of correct slots (best of asc/desc in order mode)
  const check = (arr: number[]): number => {
    if (isGroups) return arr.filter((it, s) => items[it].cat === L.slots[s].cat).length
    const vals = arr.map((it) => items[it].v ?? 0)
    const asc = vals.filter((v, s) => v === (items[target[s]].v ?? 0)).length
    const desc = vals.filter((v, s) => v === (items[target[n - 1 - s]].v ?? 0)).length
    return Math.max(asc, desc)
  }

  const snap0 = useMemo(() => {
    const d = initial as { arr?: unknown; hist?: unknown } | undefined
    const okA = (a: unknown): a is number[] => Array.isArray(a) && a.length === n && new Set(a).size === n && a.every((v) => Number.isInteger(v) && v >= 0 && v < n)
    if (!d || !okA(d.arr)) return null
    return { arr: d.arr, hist: Array.isArray(d.hist) ? (d.hist as unknown[]).filter(okA).slice(-20) : [] }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const [arr, setArr] = useState<number[]>(() => snap0?.arr ?? initArr())
  const [hist, setHist] = useState<number[][]>(() => snap0?.hist ?? [])
  useAutoSave(onState, () => ({ arr, hist }), [arr, hist])
  const [drag, setDrag] = useState<{ it: number; x: number; y: number; over: number } | null>(null)
  const [shakeI, setShakeI] = useState<number | null>(null)
  const [spot, setSpot] = useState<number[]>([])
  const doneRef = useRef(false)
  const aRef = useRef(arr); aRef.current = arr

  const correct = check(arr)
  // smart lock: slots holding an item that is already in its final valid place
  const lockedSlots = useMemo(() => {
    const set = new Set<number>()
    if (isGroups) { arr.forEach((it, s) => { if (items[it].cat === L.slots[s].cat) set.add(s) }); return set }
    const vals = arr.map((it) => items[it].v ?? 0)
    const okA = vals.map((v, s) => v === (items[target[s]].v ?? 0))
    const okD = vals.map((v, s) => v === (items[target[n - 1 - s]].v ?? 0))
    const ca = okA.filter(Boolean).length, cd = okD.filter(Boolean).length
    // only commit to an orientation once it is unambiguous
    vals.forEach((_, s) => { if (ca > cd ? okA[s] : cd > ca ? okD[s] : okA[s] && okD[s]) set.add(s) })
    return set
  }, [arr]) // eslint-disable-line react-hooks/exhaustive-deps
  const lockRef = useRef(lockedSlots); lockRef.current = lockedSlots
  useEffect(() => {
    onProgress(correct, n)
    if (correct === n && !doneRef.current) { doneRef.current = true; setTimeout(onDone, 350) }
  }, [correct]) // eslint-disable-line react-hooks/exhaustive-deps

  const slotOf = (it: number) => arr.indexOf(it)
  const nearest = (x: number, y: number) => {
    let b = 0, bd = Infinity
    L.slots.forEach((s, j) => { const d = Math.hypot(s.x - x, s.y - y); if (d < bd) { bd = d; b = j } })
    return b
  }
  const swap = (a: number, b: number) => {
    const cur = aRef.current.slice();[cur[a], cur[b]] = [cur[b], cur[a]]
    setHist((h) => pushHist(h, aRef.current)); setArr(cur)
  }

  const onDown = (it: number, e: React.PointerEvent) => {
    if (locked || doneRef.current) return
    e.stopPropagation()
    if (lockRef.current.has(aRef.current.indexOf(it))) return
    e.preventDefault()
    const from = aRef.current.indexOf(it)
    trackPointer(e, toLocal, scale, {
      move: (p) => {
        if (!p.moved) return
        setDrag((d) => { if (!d) { sound.ui('pop_up'); sound.vibrate(5) } return { it, x: p.dx, y: p.dy, over: nearest(p.dx, p.dy) } })
      },
      end: (p) => {
        setDrag(null)
        if (!p.moved) return
        const to = nearest(p.dx, p.dy)
        if (lockRef.current.has(to)) { setShakeI(it); setTimeout(() => setShakeI(null), 320); sound.material('soft'); sound.resetCombo() }
        else if (to !== from) { swap(from, to); sound.ui('snap', 'wood'); sound.vibrate(20); onAction('move') }
        else { sound.material('soft'); sound.resetCombo() }
      },
    })
  }

  useImperativeHandle(ref, () => ({
    undo: () => setHist((h) => { if (!h.length) return h; setArr(h[h.length - 1]); doneRef.current = false; sound.ui('pop_up'); return h.slice(0, -1) }),
    reset: () => { setArr(initArr()); setHist([]); doneRef.current = false },
    hint: () => {
      const cur = aRef.current
      let pair: [number, number] | null = null
      if (isGroups) {
        const bad = cur.map((it, s) => (items[it].cat !== L.slots[s].cat ? s : -1)).filter((s) => s >= 0)
        for (const s of bad) {
          const j = bad.find((q) => q !== s && items[cur[q]].cat === L.slots[s].cat)
          if (j != null) { pair = [s, j]; break }
        }
        if (!pair && bad.length) { // chain: take any item with the right category from a correctly placed slot? fall back to first bad
          const s = bad[0]; const j = cur.findIndex((it, q) => q !== s && items[it].cat === L.slots[s].cat && items[cur[s]].cat !== undefined)
          if (j >= 0) pair = [s, j]
        }
      } else {
        const vals = cur.map((it) => items[it].v ?? 0)
        const asc = vals.filter((v, s) => v === (items[target[s]].v ?? 0)).length
        const desc = vals.filter((v, s) => v === (items[target[n - 1 - s]].v ?? 0)).length
        const tv = (s: number) => items[asc >= desc ? target[s] : target[n - 1 - s]].v ?? 0
        for (let s = 0; s < n && !pair; s++) {
          if (vals[s] === tv(s)) continue
          const j = vals.findIndex((v, q) => q !== s && v === tv(s) && v !== tv(q))
          if (j >= 0) pair = [s, j]
        }
      }
      if (!pair) return
      swap(pair[0], pair[1]); setSpot(pair); setTimeout(() => setSpot([]), 1500); sound.ui('snap', 'wood')
    },
  }))

  const unit = L.cs * 0.9 / L.maxS
  return (
    <div className="absolute inset-0">
      {L.shelves.map((s, i) => (
        <div key={i}>
          <div className="absolute" style={{ left: s.x, top: s.y, width: s.w, height: 16, borderRadius: 8, background: 'linear-gradient(#E3B98F,#C98F63)', boxShadow: '-3px 5px 8px var(--shadow), inset 0 2px 0 rgba(255,255,255,.4)' }} />
          {s.icon && (
            <div className="absolute glass grid place-items-center" style={{ left: 8, top: s.y - L.rowH / 2 - 18, width: 46, height: 46, borderRadius: 16 }}>
              <ItemSprite k={s.icon} c="#C9CFD6" w={32} h={32} />
            </div>
          )}
        </div>
      ))}
      {L.slots.map((s, j) => (
        <div key={j} className="absolute" style={{
          left: s.x - L.cs / 2 + 2, top: s.y - L.rowH / 2, width: L.cs - 4, height: L.rowH, borderRadius: 14,
          background: drag?.over === j ? 'rgba(107,191,122,.25)' : 'var(--slot)', opacity: drag?.over === j ? 1 : 0.55, transition: 'background .15s',
        }} />
      ))}
      {spot.map((j) => <Spotlight key={j} x={L.slots[j].x} y={L.slots[j].y} />)}
      {items.map((it, i) => {
        const dragging = drag?.it === i
        const s = L.slots[slotOf(i)]
        const sz = it.s ?? 1
        const h = L.rowH * 0.72 * sz / L.maxS * 1.05
        const w = unit * sz
        const x = dragging ? drag!.x : s.x, y = dragging ? drag!.y : s.y + L.rowH / 2 - 8 - h / 2
        return (
          <div key={i} className={`cb ${shakeI === i ? 'shake' : ''}`} onPointerDown={(e) => onDown(i, e)}
            style={{
              position: 'absolute', left: 0, top: 0, width: L.cs, height: h, display: 'grid', placeItems: 'center', touchAction: 'none', cursor: lockedSlots.has(slotOf(i)) ? 'default' : 'grab',
              zIndex: dragging ? 50 : 4, ['--i' as string]: i,
              transform: `translate(${x - L.cs / 2}px, ${y - h / 2}px) scale(${dragging ? 1.08 : 1}) rotate(${dragging ? 4 : 0}deg)`,
              transition: dragging ? 'none' : 'transform .38s cubic-bezier(.2,.9,.3,1.1)',
              filter: dragging ? 'drop-shadow(-6px 12px 8px rgba(92,68,52,.3))' : undefined,
            }}>
            {/* expanded invisible hitbox */}
            <div style={{ position: 'absolute', left: -4, right: -4, top: -8, bottom: -10 }} />
            <ItemSprite k={it.k} c={it.c} h={h} w={w} />
            {lockedSlots.has(slotOf(i)) && !dragging && <LockTick right={0} top={-2} />}
          </div>
        )
      })}
    </div>
  )
})
