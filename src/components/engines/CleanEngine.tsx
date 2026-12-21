import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react'
import type { CleanStage, EngineHandle, EngineProps } from '../../types/game'
import { sound } from '../../audio/soundEngine'
import { ItemSprite } from '../ItemSprite'
import { HandDrag, Panel, UNDO_MAX, pushHist, trackPointer, useAutoSave } from './shared'
import { mulberry32 } from '../../rng'

const SX = 18, SY = 34, SW = 324, SH = 430 // surface rect (virtual px)
const DPR = 2
const BIN = { x: 296, y: 508 }

export const CleanEngine = forwardRef<EngineHandle, EngineProps<CleanStage>>(function CleanEngine(props, ref) {
  return props.stage.mode === 'wipe' ? <Wipe {...props} fwd={ref} /> : <Sweep {...props} fwd={ref} />
})

type Fwd = { fwd: React.ForwardedRef<EngineHandle> }

function paintMess(ctx: CanvasRenderingContext2D, mess: string, seed: number) {
  const rnd = mulberry32(seed)
  ctx.clearRect(0, 0, SW, SH)
  const col = mess === 'foam' ? [255, 255, 255] : mess === 'dust' ? [150, 145, 150] : [128, 90, 62]
  const blobs = 16
  for (let i = 0; i < blobs; i++) {
    const x = rnd() * SW, y = rnd() * SH, r = 36 + rnd() * 52
    const g = ctx.createRadialGradient(x, y, 2, x, y, r)
    const a = mess === 'foam' ? 0.96 : 0.82
    g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(0.7, `rgba(${col},${a * 0.8})`); g.addColorStop(1, `rgba(${col},0)`)
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill()
  }
  // spots / bubbles
  for (let i = 0; i < 70; i++) {
    const x = rnd() * SW, y = rnd() * SH, r = 2 + rnd() * 7
    if (mess === 'foam') {
      ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.strokeStyle = 'rgba(160,200,225,.8)'; ctx.lineWidth = 1.5
      ctx.beginPath(); ctx.arc(x, y, r + 3, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
    } else {
      ctx.fillStyle = `rgba(${col},.9)`; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill()
    }
  }
}

/** A recorded wipe: 's' = sponge stroke (flat x,y pairs), 'c' = hint circles (flat x,y,r triples). Canvas coords. */
interface Stroke { k: 's' | 'c'; p: number[] }
interface WipeSnap { seed: number; strokes: Stroke[]; baked: number }
const newSeed = () => 1000 + Math.floor(Math.random() * 9000)

function replayStroke(ctx: CanvasRenderingContext2D, st: Stroke) {
  ctx.save(); ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.globalCompositeOperation = 'destination-out'
  if (st.k === 's') {
    ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = 56; ctx.strokeStyle = '#000'
    ctx.beginPath(); ctx.moveTo(st.p[0], st.p[1])
    if (st.p.length === 2) ctx.lineTo(st.p[0] + 0.01, st.p[1])
    for (let i = 2; i < st.p.length; i += 2) ctx.lineTo(st.p[i], st.p[i + 1])
    ctx.stroke()
  } else {
    for (let i = 0; i + 2 < st.p.length; i += 3) { ctx.beginPath(); ctx.arc(st.p[i], st.p[i + 1], st.p[i + 2], 0, Math.PI * 2); ctx.fill() }
  }
  ctx.restore()
}

function Wipe({ stage, toLocal, scale, onProgress, onDone, onAction, tutorial, markTutorial, toolSprite, locked, initial, onState, fwd }: EngineProps<CleanStage> & Fwd) {
  const cv = useRef<HTMLCanvasElement>(null)
  const [sv, setSv] = useState<WipeSnap>(() => {
    const d = initial as Partial<WipeSnap> | undefined
    const ok = d && Number.isFinite(d.seed) && Array.isArray(d.strokes) && d.strokes.every((x) => x && (x.k === 's' || x.k === 'c') && Array.isArray(x.p) && x.p.every(Number.isFinite))
    return ok ? { seed: d!.seed!, strokes: d!.strokes!, baked: Math.max(0, Math.min(d!.baked ?? 0, d!.strokes!.length)) } : { seed: newSeed(), strokes: [], baked: 0 }
  })
  const svRef = useRef(sv); svRef.current = sv
  useAutoSave(onState, () => sv, [sv])
  const [sponge, setSponge] = useState<{ x: number; y: number } | null>(null)
  const [fading, setFading] = useState(false)
  const dirty = useRef<[number, number][]>([])
  const doneRef = useRef(false)
  const last = useRef<{ x: number; y: number } | null>(null)
  const frac = useRef(0)
  const mess = stage.mess ?? 'dirt'

  useEffect(() => {
    const c = cv.current!; const ctx = c.getContext('2d', { willReadFrequently: true })!
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, c.width, c.height); ctx.scale(DPR, DPR)
    paintMess(ctx, mess, sv.seed)
    const data = ctx.getImageData(0, 0, c.width, c.height).data
    const pts: [number, number][] = []
    for (let y = 8; y < c.height; y += 16) for (let x = 8; x < c.width; x += 16) if (data[(y * c.width + x) * 4 + 3] > 60) pts.push([x, y])
    dirty.current = pts; doneRef.current = false; frac.current = 0; setFading(false); onProgress(0, 4)
    // restore saved stains: replay every recorded stroke on top of the pristine mess
    if (svRef.current.strokes.length) { svRef.current.strokes.forEach((st) => replayStroke(ctx, st)); measure() }
  }, [sv.seed]) // eslint-disable-line react-hooks/exhaustive-deps

  /** repaint from scratch with a given stroke list (undo) */
  const repaint = (strokes: Stroke[]) => {
    const c = cv.current!; const ctx = c.getContext('2d', { willReadFrequently: true })!
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, c.width, c.height); ctx.scale(DPR, DPR)
    paintMess(ctx, mess, svRef.current.seed)
    strokes.forEach((st) => replayStroke(ctx, st))
    doneRef.current = false; setFading(false); measure()
  }
  const commitStroke = (st: Stroke) => setSv((v) => {
    const strokes = [...v.strokes, st]
    return { ...v, strokes, baked: Math.max(v.baked, strokes.length - UNDO_MAX) }
  })

  const measure = () => {
    const c = cv.current!; const ctx = c.getContext('2d', { willReadFrequently: true })!
    const data = ctx.getImageData(0, 0, c.width, c.height).data
    let cleared = 0
    for (const [x, y] of dirty.current) if (data[(y * c.width + x) * 4 + 3] < 40) cleared++
    frac.current = cleared / Math.max(1, dirty.current.length)
    onProgress(Math.min(4, Math.floor((frac.current / 0.85) * 4)), 4)
    if (frac.current >= 0.85 && !doneRef.current) {
      doneRef.current = true; setFading(true); setSponge(null)
      sound.ui('pop_up'); sound.vibrate([15, 30, 15]); setTimeout(onDone, 650)
    }
  }
  const eraseCircle = (x: number, y: number, r = 40) => {
    const ctx = cv.current!.getContext('2d')!; ctx.save(); ctx.setTransform(DPR, 0, 0, DPR, 0, 0)
    ctx.globalCompositeOperation = 'destination-out'; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.restore()
  }

  const onDown = (e: React.PointerEvent) => {
    if (locked || doneRef.current) return
    e.preventDefault(); markTutorial('clean')
    const ctx = cv.current!.getContext('2d')!
    let n = 0
    const draw = (px: number, py: number) => {
      const x = px - SX, y = py - SY
      ctx.save(); ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.globalCompositeOperation = 'destination-out'
      ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = 56; ctx.strokeStyle = '#000'
      ctx.beginPath(); const l = last.current
      ctx.moveTo(l ? l.x - SX : x, l ? l.y - SY : y); ctx.lineTo(x + 0.01, y); ctx.stroke(); ctx.restore()
      last.current = { x: px, y: py }
    }
    const p0 = toLocal(e.clientX, e.clientY)
    const rec: number[] = [Math.round(p0.x - SX), Math.round(p0.y - SY)]
    last.current = null; draw(p0.x, p0.y); setSponge(p0); sound.swish()
    trackPointer(e, toLocal, scale, {
      move: (p) => {
        draw(p.x, p.y); setSponge({ x: p.x, y: p.y }); sound.swish(); if (++n % 6 === 0) measure()
        const x = Math.round(p.x - SX), y = Math.round(p.y - SY)
        if (Math.hypot(x - rec[rec.length - 2], y - rec[rec.length - 1]) >= 3) rec.push(x, y)
      },
      end: (p) => {
        last.current = null; setSponge(null)
        const x = Math.round(p.x - SX), y = Math.round(p.y - SY)
        if (p.moved && (x !== rec[rec.length - 2] || y !== rec[rec.length - 1])) rec.push(x, y)
        commitStroke({ k: 's', p: rec }); measure(); onAction('move')
      },
    })
  }

  useImperativeHandle(fwd, () => ({
    undo: () => {
      const v = svRef.current
      if (v.strokes.length <= v.baked) return
      const strokes = v.strokes.slice(0, -1)
      setSv({ ...v, strokes }); repaint(strokes); sound.ui('pop_up')
    },
    reset: () => setSv({ seed: newSeed(), strokes: [], baked: 0 }),
    hint: () => {
      const pts = dirty.current; if (!pts.length) return
      const circles: number[] = []
      for (let i = 0; i < Math.ceil(pts.length / 40); i++) {
        const [x, y] = pts[Math.floor(Math.random() * pts.length)]
        eraseCircle(x / DPR, y / DPR, 70); circles.push(Math.round(x / DPR), Math.round(y / DPR), 70)
      }
      commitStroke({ k: 'c', p: circles })
      sound.material('clean'); measure()
    },
  }))

  return (
    <div className="absolute inset-0">
      <Panel x={SX - 6} y={SY - 6} w={SW + 12} h={SH + 12} r={26} />
      {/* sparkle surface */}
      <div className="absolute" style={{ left: SX, top: SY, width: SW, height: SH, borderRadius: 20, background: 'repeating-linear-gradient(135deg, rgba(107,191,122,.07) 0 22px, rgba(255,158,125,.06) 22px 44px)' }} />
      <canvas ref={cv} width={SW * DPR} height={SH * DPR} onPointerDown={onDown}
        style={{ position: 'absolute', left: SX, top: SY, width: SW, height: SH, borderRadius: 20, touchAction: 'none', opacity: fading ? 0 : 1, transition: 'opacity .6s' }} />
      {fading && Array.from({ length: 10 }, (_, i) => (
        <div key={i} className="absolute pointer-events-none" style={{ left: SX + 30 + ((i * 97) % 260), top: SY + 30 + ((i * 53) % 360), animation: `sparkle ${0.7 + (i % 3) * 0.2}s ${i * 0.05}s ease-out both` }}>
          <svg width="22" height="22" viewBox="0 0 24 24"><path d="M12 1l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="#FFD166" /></svg>
        </div>
      ))}
      {sponge && <div className="absolute pointer-events-none z-30" style={{ left: sponge.x - 28 + 8, top: sponge.y - 30 - 14, transform: 'rotate(-12deg)' }}><ItemSprite k={toolSprite} w={64} h={56} /></div>}
      {!tutorial.clean && !sponge && <HandDrag from={{ x: SX + 80, y: SY + 120 }} to={{ x: SX + 240, y: SY + 220 }} />}
    </div>
  )
}

function Sweep({ stage, toLocal, scale, onProgress, onDone, onAction, tutorial, markTutorial, locked, initial, onState, fwd }: EngineProps<CleanStage> & Fwd) {
  const n = stage.n ?? 6
  const crumbs = useMemo(() => {
    const rnd = mulberry32(n * 977 + 13)
    return Array.from({ length: n }, (_, i) => ({
      x: SX + 40 + rnd() * (SW - 80), y: SY + 40 + rnd() * (SH - 130), s: 0.8 + rnd() * 0.7, rot: rnd() * 360,
      c: stage.mess === 'dust' ? ['#9A8E86', '#B3A79E', '#8C7F78'][i % 3] : ['#C98F63', '#A87050', '#E3B98F'][i % 3],
    }))
  }, [n, stage.mess])
  const snap0 = useMemo(() => {
    const d = initial as { gone?: unknown; hist?: unknown } | undefined
    if (!d || !Array.isArray(d.gone) || d.gone.length !== n) return null
    return { gone: (d.gone as unknown[]).map(Boolean), hist: Array.isArray(d.hist) ? (d.hist as unknown[]).filter((v): v is number => Number.isInteger(v) && (v as number) >= 0 && (v as number) < n).slice(-UNDO_MAX) : [] }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const [gone, setGone] = useState<boolean[]>(() => snap0?.gone ?? Array(n).fill(false))
  const [flying, setFlying] = useState<number | null>(null)
  const [drag, setDrag] = useState<{ i: number; x: number; y: number } | null>(null)
  const [binWob, setBinWob] = useState(0)
  const [hist, setHist] = useState<number[]>(() => snap0?.hist ?? [])
  useAutoSave(onState, () => ({ gone, hist }), [gone, hist])
  const doneRef = useRef(false)
  const gRef = useRef(gone); gRef.current = gone
  const left = gone.filter((g) => !g).length

  useEffect(() => {
    onProgress(n - left, n)
    if (left === 0 && !doneRef.current) { doneRef.current = true; setTimeout(onDone, 400) }
  }, [left]) // eslint-disable-line react-hooks/exhaustive-deps

  const sweepAway = (i: number) => {
    setGone((g) => g.map((v, k) => (k === i ? true : v))); setHist((h) => pushHist(h, i)); setBinWob((b) => b + 1)
    sound.material('soft'); sound.ui('snap', 'soft'); sound.vibrate(20); onAction('move')
  }

  const onDown = (i: number, e: React.PointerEvent) => {
    if (locked || doneRef.current || gRef.current[i]) return
    e.preventDefault(); e.stopPropagation(); markTutorial('clean')
    trackPointer(e, toLocal, scale, {
      move: (p) => { if (p.moved) { setDrag((d) => { if (!d) sound.ui('pop_up'); return { i, x: p.dx, y: p.dy } }); sound.swish() } },
      end: (p) => {
        setDrag(null)
        if (p.moved && Math.hypot(p.dx - BIN.x, p.dy - BIN.y) < 62) sweepAway(i)
      },
    })
  }

  useImperativeHandle(fwd, () => ({
    undo: () => { const i = hist[hist.length - 1]; if (i == null) return; setGone((g) => g.map((v, k) => (k === i ? false : v))); setHist((h) => h.slice(0, -1)); doneRef.current = false; sound.ui('pop_up') },
    reset: () => { setGone(Array(n).fill(false)); setHist([]); doneRef.current = false },
    hint: () => {
      const i = gRef.current.findIndex((g) => !g); if (i < 0) return
      setFlying(i); setTimeout(() => { setFlying(null); sweepAway(i) }, 600)
    },
  }))

  const first = gone.findIndex((g) => !g)
  return (
    <div className="absolute inset-0">
      <Panel x={SX - 6} y={SY - 6} w={SW + 12} h={SH + 12} r={26} />
      <div className="absolute" style={{ left: SX, top: SY, width: SW, height: SH, borderRadius: 20, background: 'repeating-linear-gradient(135deg, rgba(107,191,122,.07) 0 22px, rgba(255,158,125,.06) 22px 44px)' }} />
      <div className="absolute" key={binWob} style={{ left: BIN.x - 40, top: BIN.y - 44, animation: binWob ? 'shake .3s' : undefined }}>
        <ItemSprite k="bin" w={80} h={90} />
      </div>
      {crumbs.map((c, i) => {
        if (gone[i]) return null
        const dragging = drag?.i === i
        const fl = flying === i
        const x = dragging ? drag!.x : fl ? BIN.x : c.x, y = dragging ? drag!.y : fl ? BIN.y : c.y
        return (
          <div key={i} onPointerDown={(e) => onDown(i, e)} className="cb" style={{
            position: 'absolute', left: 0, top: 0, width: 56, height: 56, display: 'grid', placeItems: 'center', touchAction: 'none', zIndex: dragging ? 50 : 5,
            transform: `translate(${x - 28}px, ${y - 28}px) scale(${dragging ? 1.25 : 1}) rotate(${dragging ? 8 : c.rot}deg)`,
            transition: dragging ? 'none' : 'transform .5s cubic-bezier(.4,0,.2,1)', ['--i' as string]: i,
          }}>
            <ItemSprite k="crumb" c={c.c} w={34 * c.s} h={34 * c.s} />
          </div>
        )
      })}
      {!tutorial.clean && first >= 0 && !drag && <HandDrag from={{ x: crumbs[first].x, y: crumbs[first].y }} to={BIN} />}
    </div>
  )
}
