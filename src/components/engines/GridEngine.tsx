import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react'
import type { EngineHandle, EngineProps, GridStage } from '../../types/game'
import { sound } from '../../audio/soundEngine'
import { ItemSprite } from '../ItemSprite'
import { bounds, generateGrid, rotateCells, type Cell } from './gridGen'
import { HandTap, Panel, Spotlight, pushHist, trackPointer, useAutoSave } from './shared'
import { shade } from '../../rng'

interface PS { pos: { r: number; c: number } | null; rot: number }
const BX_TOP = 22

export const GridEngine = forwardRef<EngineHandle, EngineProps<GridStage>>(function GridEngine(props, ref) {
  const { stage, toLocal, scale, onProgress, onDone, onAction, tutorial, markTutorial, locked, initial, onState } = props
  const pieces = useMemo(() => generateGrid(stage), [stage])
  const { rows, cols } = stage

  // ----- layout -----
  const L = useMemo(() => {
    const dims = pieces.map((p) => { const b = bounds(p.base); return Math.max(b.w, b.h) })
    const build = (c: number) => {
      const bw = cols * c, bh = rows * c
      const bx = (360 - bw) / 2, by = BX_TOP
      const trayY = by + bh + 22, trayH = 560 - trayY - 6
      let t = Math.min(c * 0.8, 38), bays: { x: number; y: number; s: number }[] = []
      for (; t >= 10; t -= 1) {
        const gap = 6; bays = []
        const rowsArr: { idx: number[]; w: number }[] = [{ idx: [], w: 0 }]
        pieces.forEach((_, i) => {
          const sz = dims[i] * t
          let cur = rowsArr[rowsArr.length - 1]
          if (cur.w + sz + (cur.idx.length ? gap : 0) > 340) { cur = { idx: [], w: 0 }; rowsArr.push(cur) }
          cur.w += sz + (cur.idx.length ? gap : 0); cur.idx.push(i)
        })
        const rh = rowsArr.map((r) => Math.max(...r.idx.map((i) => dims[i] * t)))
        const total = rh.reduce((a, b2) => a + b2, 0) + gap * (rowsArr.length - 1)
        if (total <= trayH) {
          let y = trayY + (trayH - total) / 2
          const out: { x: number; y: number; s: number }[] = Array(pieces.length)
          rowsArr.forEach((r, ri) => {
            let x = (360 - r.w) / 2
            r.idx.forEach((i) => { out[i] = { x, y, s: dims[i] * t }; x += dims[i] * t + gap })
            y += rh[ri] + gap
          })
          bays = out; break
        }
      }
      return { c, bw, bh, bx, by, t, bays, trayY, trayH }
    }
    // shrink the board until the tray pieces stay comfortably tappable
    let c = Math.min(54, Math.floor(328 / cols), Math.floor((560 - BX_TOP - 14 - 150) / rows))
    let best = build(c)
    while (c > 30 && (best.bays.length === 0 || best.t < Math.min(26, best.c * 0.62))) { c -= 2; best = build(c) }
    return best
  }, [pieces, cols, rows])

  const init = useCallback((): PS[] => pieces.map((p) => ({ pos: null, rot: p.rot0 })), [pieces])
  const snap0 = useMemo(() => {
    const d = initial as { ps?: unknown; hist?: unknown } | undefined
    const okPs = (a: unknown): a is PS[] => Array.isArray(a) && a.length === pieces.length && a.every((x: PS) =>
      x && Number.isInteger(x.rot) && (x.pos === null || (Number.isInteger(x.pos?.r) && Number.isInteger(x.pos?.c))))
    if (!d || !okPs(d.ps)) return null
    return { ps: d.ps, hist: Array.isArray(d.hist) ? (d.hist as unknown[]).filter(okPs).slice(-20) : [] }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const [ps, setPs] = useState<PS[]>(() => snap0?.ps ?? init())
  const [hist, setHist] = useState<PS[][]>(() => snap0?.hist ?? [])
  const [spring, setSpring] = useState<number | null>(null)
  useAutoSave(onState, () => ({ ps, hist }), [ps, hist])
  const [drag, setDrag] = useState<{ i: number; x: number; y: number } | null>(null)
  const [sel, setSel] = useState<number | null>(null)
  const [shakeI, setShakeI] = useState<number | null>(null)
  const [spot, setSpot] = useState<{ x: number; y: number } | null>(null)
  const doneRef = useRef(false)
  const psRef = useRef(ps); psRef.current = ps

  const cellsOf = useCallback((i: number, rot: number): Cell[] => rotateCells(pieces[i].base, rot), [pieces])

  const occupied = useCallback((state: PS[], skip: number) => {
    const set = new Set<string>()
    state.forEach((s, i) => { if (i !== skip && s.pos) cellsOf(i, s.rot).forEach(([r, c]) => set.add(`${s.pos!.r + r},${s.pos!.c + c}`)) })
    return set
  }, [cellsOf])
  const fits = useCallback((state: PS[], i: number, rot: number, r: number, c: number) => {
    const occ = occupied(state, i)
    return cellsOf(i, rot).every(([cr, cc]) => {
      const rr = r + cr, ccc = c + cc
      return rr >= 0 && rr < rows && ccc >= 0 && ccc < cols && !occ.has(`${rr},${ccc}`)
    })
  }, [occupied, cellsOf, rows, cols])

  const placedCount = ps.filter((p) => p.pos).length
  useEffect(() => {
    onProgress(placedCount, pieces.length)
    if (placedCount === pieces.length && !doneRef.current) { doneRef.current = true; setSel(null); setTimeout(onDone, 350) }
  }, [placedCount]) // eslint-disable-line react-hooks/exhaustive-deps

  const commit = (next: PS[]) => { setHist((h) => pushHist(h, psRef.current)); setPs(next); onAction('move') }

  const rotatePiece = (i: number) => {
    const cur = psRef.current[i]; const nr = (cur.rot + 1) % 4
    markTutorial('rotate')
    if (!cur.pos) {
      setPs((s) => s.map((p, k) => (k === i ? { ...p, rot: nr } : p)))
      sound.ui('click_rotate'); sound.vibrate(10); return
    }
    const { r, c } = cur.pos
    const cand: [number, number][] = [[0, 0]]
    for (let d = 1; d <= 2; d++) for (let dr = -d; dr <= d; dr++) for (let dc = -d; dc <= d; dc++) if (Math.max(Math.abs(dr), Math.abs(dc)) === d) cand.push([dr, dc])
    for (const [dr, dc] of cand) {
      if (fits(psRef.current, i, nr, r + dr, c + dc)) {
        commit(psRef.current.map((p, k) => (k === i ? { pos: { r: r + dr, c: c + dc }, rot: nr } : p)))
        sound.ui('click_rotate'); sound.vibrate(10); return
      }
    }
    setShakeI(i); setTimeout(() => setShakeI(null), 320); sound.material('soft')
  }

  const onDown = (i: number, e: React.PointerEvent) => {
    if (locked || doneRef.current) return
    e.stopPropagation(); e.preventDefault()
    const from = psRef.current[i]
    setSel(i); markTutorial('drag')
    let started = false
    trackPointer(e, toLocal, scale, {
      move: (p) => {
        if (!p.moved) return
        if (!started) { started = true; sound.ui('pop_up'); sound.vibrate(5) }
        setDrag({ i, x: p.dx, y: p.dy })
      },
      end: (p) => {
        setDrag(null)
        if (!p.moved) { rotatePiece(i); return }
        const cells = cellsOf(i, from.rot); const b = bounds(cells)
        const left = p.dx - (b.w * L.c) / 2, top = p.dy - (b.h * L.c) / 2
        const fc = (left - L.bx) / L.c, fr = (top - L.by) / L.c
        const base = psRef.current
        const cand: [number, number, number][] = []
        for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
          const rr = Math.round(fr) + dr, cc = Math.round(fc) + dc
          cand.push([rr, cc, Math.hypot(rr - fr, cc - fc)])
        }
        cand.sort((a, b2) => a[2] - b2[2])
        const ok = cand.find(([rr, cc, d]) => d < 1.15 && fits(base, i, from.rot, rr, cc))
        if (ok) {
          commit(base.map((s, k) => (k === i ? { pos: { r: ok[0], c: ok[1] }, rot: from.rot } : s)))
          sound.ui('snap', 'soft'); sound.vibrate(20)
        } else {
          // dropped out of bounds / overlapping: spring back to the previous cell, or to the tray
          setSpring(i); setTimeout(() => setSpring((v) => (v === i ? null : v)), 520)
          sound.material('soft'); sound.vibrate(8)
        }
      },
    })
  }

  useImperativeHandle(ref, () => ({
    undo: () => {
      setHist((h) => {
        if (!h.length) return h
        setPs(h[h.length - 1]); doneRef.current = false; sound.ui('pop_up'); return h.slice(0, -1)
      })
    },
    reset: () => { setPs(init()); setHist([]); setSel(null); doneRef.current = false },
    hint: () => {
      const cur = psRef.current
      const order = pieces.map((p, i) => i).sort((a, b) => pieces[b].base.length - pieces[a].base.length)
      const i = order.find((k) => !(cur[k].pos && cur[k].rot === 0 && cur[k].pos!.r === pieces[k].solR && cur[k].pos!.c === pieces[k].solC))
      if (i == null) return
      const p = pieces[i]
      const target = new Set(p.base.map(([r, c]) => `${p.solR + r},${p.solC + c}`))
      const next = cur.map((s, k) => {
        if (k === i) return s
        if (!s.pos) return s
        const hitsTarget = cellsOf(k, s.rot).some(([r, c]) => target.has(`${s.pos!.r + r},${s.pos!.c + c}`))
        return hitsTarget ? { ...s, pos: null } : s
      })
      next[i] = { pos: { r: p.solR, c: p.solC }, rot: 0 }
      setHist((h) => pushHist(h, cur)); setPs(next)
      const b = bounds(p.base)
      setSpot({ x: L.bx + (p.solC + b.w / 2) * L.c, y: L.by + (p.solR + b.h / 2) * L.c })
      setTimeout(() => setSpot(null), 1600)
      sound.ui('snap', 'soft')
    },
  }))

  // ----- rendering -----
  const rendered = pieces.map((p, i) => {
    const s = ps[i]
    const cells = cellsOf(i, s.rot); const b = bounds(cells)
    const W = b.w * L.c, H = b.h * L.c
    let x: number, y: number, k = 1, rot = 0, z = 1, anim = true
    if (drag && drag.i === i) { x = drag.x - W / 2; y = drag.y - H / 2; k = 1.08; rot = 4; z = 50; anim = false }
    else if (s.pos) { x = L.bx + s.pos.c * L.c; y = L.by + s.pos.r * L.c; z = 5 }
    else {
      const bay = L.bays[i]; const ts = L.t
      k = ts / L.c; x = bay.x + (bay.s - b.w * ts) / 2; y = bay.y + (bay.s - b.h * ts) / 2; z = 3
    }
    const tx = x - (W * (1 - k)) / 2, ty = y - (H * (1 - k)) / 2
    const set = new Set(cells.map(([r, c]) => `${r},${c}`))
    // icon cell: closest to bbox centre
    const icell = cells.slice().sort((a, c2) => Math.hypot(a[0] - (b.h - 1) / 2, a[1] - (b.w - 1) / 2) - Math.hypot(c2[0] - (b.h - 1) / 2, c2[1] - (b.w - 1) / 2))[0]
    const pad = Math.round(L.c * 0.2) + (k < 0.8 ? 6 : 0)
    return (
      <div key={p.id} className={`cb ${shakeI === i ? 'shake' : ''}`} onPointerDown={(e) => onDown(i, e)}
        style={{
          position: 'absolute', left: 0, top: 0, width: W, height: H, zIndex: z, touchAction: 'none', cursor: 'grab',
          transform: `translate(${tx}px, ${ty}px) scale(${k}) rotate(${rot}deg)`,
          transition: !anim ? 'none' : spring === i ? 'transform .5s cubic-bezier(.34,1.56,.64,1)' : 'transform .32s cubic-bezier(.2,.9,.3,1.1)',
          filter: drag?.i === i ? 'drop-shadow(-6px 12px 8px rgba(92,68,52,.28))' : 'drop-shadow(-2px 3px 1.5px rgba(92,68,52,.28))',
          ['--i' as string]: i,
        }}>
        <div style={{ position: 'absolute', inset: -pad }} />
        {cells.map(([r, c]) => {
          const top = !set.has(`${r - 1},${c}`), bot = !set.has(`${r + 1},${c}`), lf = !set.has(`${r},${c - 1}`), rt = !set.has(`${r},${c + 1}`)
          const m = 2.5, R = 9
          return <div key={`${r},${c}`} style={{
            position: 'absolute', left: c * L.c + (lf ? m : 0), top: r * L.c + (top ? m : 0),
            width: L.c - (lf ? m : 0) - (rt ? m : 0), height: L.c - (top ? m : 0) - (bot ? m : 0),
            background: `linear-gradient(160deg, ${shade(p.color, 0.18)}, ${p.color})`,
            borderRadius: `${top && lf ? R : 2}px ${top && rt ? R : 2}px ${bot && rt ? R : 2}px ${bot && lf ? R : 2}px`,
            boxShadow: 'inset 0 3px 0 rgba(255,255,255,.4), inset 0 -3px 0 rgba(0,0,0,.1)',
          }} />
        })}
        <div style={{ position: 'absolute', left: icell[1] * L.c, top: icell[0] * L.c, width: L.c, height: L.c, display: 'grid', placeItems: 'center', pointerEvents: 'none' }}>
          <ItemSprite k={p.sprite} c={p.color} w={L.c * 0.66} h={L.c * 0.66} style={{ filter: 'drop-shadow(0 1px 1px rgba(0,0,0,.25))' }} />
        </div>
      </div>
    )
  })

  // rotate button for selected piece
  let rotBtn = null
  if (sel != null && !locked) {
    const s = ps[sel]; const cells = cellsOf(sel, s.rot); const b = bounds(cells)
    let cx: number, top: number
    if (drag && drag.i === sel) { cx = drag.x; top = drag.y - (b.h * L.c) / 2 }
    else if (s.pos) { cx = L.bx + (s.pos.c + b.w / 2) * L.c; top = L.by + s.pos.r * L.c }
    else { const bay = L.bays[sel]; cx = bay.x + bay.s / 2; top = bay.y + (bay.s - b.h * L.t) / 2 }
    const bx = Math.min(332, Math.max(28, cx)), by = Math.max(24, top - 30)
    rotBtn = (
      <button aria-label="rotate" className="glass round-btn absolute z-[60] grid place-items-center rounded-full anim-pop"
        style={{ left: bx - 22, top: by - 22, width: 44, height: 44, touchAction: 'none' }}
        onPointerDown={(e) => { e.stopPropagation(); e.preventDefault(); rotatePiece(sel) }}>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--ink)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M20 12a8 8 0 11-3-6.2" /><path d="M20 3v5h-5" /></svg>
      </button>
    )
  }

  // hand cue for rotate (first tap/rotate)
  const firstTray = ps.findIndex((s) => !s.pos)
  const showHand = !tutorial.rotate && firstTray >= 0 && !drag

  return (
    <div className="absolute inset-0" onPointerDown={() => setSel(null)}>
      <Panel x={L.bx - 8} y={L.by - 8} w={L.bw + 16} h={L.bh + 16} r={20} />
      <div className="absolute" style={{ left: L.bx, top: L.by, width: L.bw, height: L.bh }}>
        {Array.from({ length: rows * cols }, (_, n) => (
          <div key={n} style={{ position: 'absolute', left: (n % cols) * L.c + 2, top: Math.floor(n / cols) * L.c + 2, width: L.c - 4, height: L.c - 4, borderRadius: 7, background: 'var(--slot)' }} />
        ))}
      </div>
      <div className="absolute glass" style={{ left: 8, right: 8, top: L.trayY - 8, bottom: 0, borderRadius: 22, opacity: 0.8 }} />
      {spot && <Spotlight x={spot.x} y={spot.y} r={70} />}
      {rendered}
      {rotBtn}
      {showHand && L.bays[firstTray] && <HandTap x={L.bays[firstTray].x + L.bays[firstTray].s / 2} y={L.bays[firstTray].y + L.bays[firstTray].s / 2} />}
    </div>
  )
})
