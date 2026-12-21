import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react'
import type { EngineHandle, EngineProps, SlotStage } from '../../types/game'
import { sound } from '../../audio/soundEngine'
import { ItemSprite } from '../ItemSprite'
import { HandDrag, LockTick, Panel, Spotlight, pushHist, trackPointer, useAutoSave } from './shared'
import { mulberry32, shuffled } from '../../rng'

const MAT: Record<string, 'wood' | 'glass' | 'metal' | 'soft'> = {
  jar: 'glass', bottle: 'glass', perfume: 'glass', cup: 'glass', plate: 'glass', pill: 'glass', syrup: 'glass', boba: 'glass',
  scissors: 'metal', hammer: 'metal', wrench: 'metal', screwdriver: 'metal', tin: 'metal', can: 'metal', clip: 'metal', fork: 'metal', spoon: 'metal', knife: 'metal',
  bear: 'soft', sock: 'soft', hat: 'soft', shirt: 'soft', towel: 'soft', butter: 'soft', egg: 'soft', macaron: 'soft', cake: 'soft',
}

export const SlotEngine = forwardRef<EngineHandle, EngineProps<SlotStage>>(function SlotEngine(props, ref) {
  const { stage, toLocal, scale, onProgress, onDone, onAction, tutorial, markTutorial, locked, initial, onState } = props
  const items = stage.items, n = items.length

  const L = useMemo(() => {
    const rows = Math.ceil(n / stage.cols)
    let cell = Math.min(92, Math.floor(318 / stage.cols))
    for (; cell > 40; cell -= 2) {
      const tc = Math.floor(330 / cell), tr = Math.ceil(n / tc)
      if (22 + rows * cell + 44 + tr * cell + 12 <= 556) break
    }
    const x0 = (360 - stage.cols * cell) / 2, y0 = 24
    const slots = items.map((_, i) => ({ x: x0 + ((i % stage.cols) + 0.5) * cell, y: y0 + (Math.floor(i / stage.cols) + 0.5) * cell }))
    const tc = Math.max(1, Math.floor(330 / cell)), trayY = y0 + rows * cell + 46
    const rnd = mulberry32(items.length * 7919 + items[0].k.length)
    const order = shuffled(items.map((_, i) => i), rnd)
    const tray: { x: number; y: number; rot: number }[] = Array(n)
    order.forEach((idx, pos) => {
      const row = Math.floor(pos / tc), inRow = Math.min(tc, n - row * tc)
      const rx = (360 - inRow * cell) / 2
      tray[idx] = { x: rx + ((pos % tc) + 0.5) * cell, y: trayY + (row + 0.5) * cell, rot: (rnd() - 0.5) * 12 }
    })
    return { rows, cell, x0, y0, slots, tray, trayY, tr: Math.ceil(n / tc) }
  }, [stage, items, n])

  const accepts = (i: number, j: number) => { const a = items[i], b = items[j]; return a.k === b.k && a.c === b.c && (a.s ?? 1) === (b.s ?? 1) }

  const snap0 = useMemo(() => {
    const d = initial as { placed?: unknown; hist?: unknown } | undefined
    const okP = (a: unknown): a is (number | null)[] => Array.isArray(a) && a.length === n && a.every((v) => v === null || (Number.isInteger(v) && v >= 0 && v < n))
    if (!d || !okP(d.placed)) return null
    return { placed: d.placed, hist: Array.isArray(d.hist) ? (d.hist as unknown[]).filter(okP).slice(-20) : [] }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const [placed, setPlaced] = useState<(number | null)[]>(() => snap0?.placed ?? Array(n).fill(null))
  const [hist, setHist] = useState<(number | null)[][]>(() => snap0?.hist ?? [])
  useAutoSave(onState, () => ({ placed, hist }), [placed, hist])
  const [drag, setDrag] = useState<{ i: number; x: number; y: number; near: number | null } | null>(null)
  const [shakeI, setShakeI] = useState<number | null>(null)
  const [spot, setSpot] = useState<number | null>(null)
  const doneRef = useRef(false)
  const pRef = useRef(placed); pRef.current = placed

  const count = placed.filter((p) => p != null).length
  useEffect(() => {
    onProgress(count, n)
    if (count === n && !doneRef.current) { doneRef.current = true; setTimeout(onDone, 350) }
  }, [count]) // eslint-disable-line react-hooks/exhaustive-deps

  const nearestSlot = (i: number, x: number, y: number, cur: (number | null)[]) => {
    let best: number | null = null, bd = Infinity
    const taken = new Set(cur.filter((v) => v != null) as number[])
    for (let j = 0; j < n; j++) {
      if (taken.has(j) || !accepts(i, j)) continue
      const d = Math.hypot(L.slots[j].x - x, L.slots[j].y - y)
      if (d < bd) { bd = d; best = j }
    }
    return bd <= 18 + L.cell * 0.34 ? best : null
  }

  const onDown = (i: number, e: React.PointerEvent) => {
    if (locked || doneRef.current) return
    if (pRef.current[i] != null) { e.stopPropagation(); return } // smart lock: snapped items stay put
    e.preventDefault(); e.stopPropagation()
    markTutorial('drag')
    const without = pRef.current.map((v, k) => (k === i ? null : v))
    trackPointer(e, toLocal, scale, {
      move: (p) => {
        if (!p.moved) return
        setDrag((d) => { if (!d) { sound.ui('pop_up'); sound.vibrate(5) } return { i, x: p.dx, y: p.dy, near: nearestSlot(i, p.dx, p.dy, without) } })
      },
      end: (p) => {
        setDrag(null)
        if (!p.moved) return
        const j = nearestSlot(i, p.dx, p.dy, without)
        if (j != null) {
          setHist((h) => pushHist(h, pRef.current))
          setPlaced(without.map((v, k) => (k === i ? j : v)))
          // placed[] is indexed by item -> slot
          sound.ui('snap', MAT[items[i].k] ?? 'wood'); sound.vibrate(20); onAction('move')
        } else {
          setShakeI(i); setTimeout(() => setShakeI(null), 320); sound.material('soft'); sound.resetCombo()
        }
      },
    })
  }

  useImperativeHandle(ref, () => ({
    undo: () => setHist((h) => { if (!h.length) return h; setPlaced(h[h.length - 1]); doneRef.current = false; sound.ui('pop_up'); return h.slice(0, -1) }),
    reset: () => { setPlaced(Array(n).fill(null)); setHist([]); doneRef.current = false },
    hint: () => {
      const cur = pRef.current
      const taken = new Set(cur.filter((v) => v != null) as number[])
      for (let i = 0; i < n; i++) {
        if (cur[i] != null) continue
        for (let j = 0; j < n; j++) {
          if (taken.has(j) || !accepts(i, j)) continue
          setHist((h) => pushHist(h, cur)); setPlaced(cur.map((v, k) => (k === i ? j : v)))
          setSpot(j); setTimeout(() => setSpot(null), 1500); sound.ui('snap', MAT[items[i].k] ?? 'wood'); return
        }
      }
    },
  }))

  const box = L.cell * 0.82
  const firstFree = placed.findIndex((p) => p == null)
  const handTarget = firstFree >= 0 ? placed.length && items.findIndex((_, j) => accepts(firstFree, j) && !placed.includes(j)) : -1

  return (
    <div className="absolute inset-0">
      <Panel x={L.x0 - 12} y={L.y0 - 12} w={stage.cols * L.cell + 24} h={L.rows * L.cell + 24} />
      <div className="absolute glass" style={{ left: 10, right: 10, top: L.trayY - 14, height: L.tr * L.cell + 22, borderRadius: 24, opacity: 0.85 }} />
      {items.map((it, j) => (
        <div key={'s' + j} className="absolute" style={{ left: L.slots[j].x - L.cell / 2, top: L.slots[j].y - L.cell / 2, width: L.cell, height: L.cell, display: 'grid', placeItems: 'center' }}>
          <div className="sil" style={{ outline: drag?.near === j ? '3px solid var(--avocado)' : 'none', borderRadius: 16, padding: 2, transition: 'outline .15s' }}>
            <ItemSprite k={it.k} c={it.c} w={box} h={box} style={{ filter: 'none' }} />
          </div>
        </div>
      ))}
      {spot != null && <Spotlight x={L.slots[spot].x} y={L.slots[spot].y} />}
      {items.map((it, i) => {
        const dragging = drag?.i === i
        const slotJ = placed[i]
        const pos = dragging ? { x: drag!.x, y: drag!.y } : slotJ != null ? L.slots[slotJ] : L.tray[i]
        const rot = dragging ? 4 : slotJ != null ? 0 : L.tray[i].rot
        return (
          <div key={'i' + i} className={`cb ${shakeI === i ? 'shake' : ''}`} onPointerDown={(e) => onDown(i, e)}
            style={{
              position: 'absolute', left: 0, top: 0, width: L.cell, height: L.cell, display: 'grid', placeItems: 'center', touchAction: 'none', cursor: slotJ != null ? 'default' : 'grab',
              zIndex: dragging ? 50 : slotJ != null ? 4 : 6,
              transform: `translate(${pos.x - L.cell / 2}px, ${pos.y - L.cell / 2}px) scale(${dragging ? 1.08 : 1}) rotate(${rot}deg)`,
              transition: dragging ? 'none' : 'transform .35s cubic-bezier(.2,.9,.3,1.1)',
              filter: dragging ? 'drop-shadow(-6px 12px 8px rgba(92,68,52,.3))' : undefined,
              ['--i' as string]: i,
            }}>
            <ItemSprite k={it.k} c={it.c} w={box} h={box} />
            {slotJ != null && <LockTick right={L.cell * 0.12} top={L.cell * 0.1} />}
          </div>
        )
      })}
      {!tutorial.drag && firstFree >= 0 && handTarget != null && handTarget >= 0 && !drag && (
        <HandDrag from={L.tray[firstFree]} to={L.slots[handTarget]} />
      )}
    </div>
  )
})
