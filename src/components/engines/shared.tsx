import { useEffect, useRef, type ReactNode } from 'react'

export type ToLocal = (cx: number, cy: number) => { x: number; y: number }
export interface DragPoint { x: number; y: number; dx: number; dy: number; moved: boolean; touch: boolean }

/**
 * Tracks one pointer gesture on `window`. `dy` is the drag point with the mobile offset (40px above the finger) applied.
 */
export function trackPointer(
  e: { clientX: number; clientY: number; pointerType: string },
  toLocal: ToLocal,
  scale: number,
  cb: { move?: (p: DragPoint) => void; end?: (p: DragPoint) => void },
) {
  const sx = e.clientX, sy = e.clientY
  const touch = e.pointerType !== 'mouse'
  const off = touch ? 40 / scale : 0
  let moved = false
  const mk = (cx: number, cy: number): DragPoint => {
    const p = toLocal(cx, cy)
    return { x: p.x, y: p.y, dx: p.x, dy: p.y - off, moved, touch }
  }
  const mv = (ev: PointerEvent) => {
    if (!moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) > 7) moved = true
    cb.move?.(mk(ev.clientX, ev.clientY))
  }
  const up = (ev: PointerEvent) => {
    window.removeEventListener('pointermove', mv)
    window.removeEventListener('pointerup', up)
    window.removeEventListener('pointercancel', up)
    cb.end?.(mk(ev.clientX, ev.clientY))
  }
  window.addEventListener('pointermove', mv)
  window.addEventListener('pointerup', up)
  window.addEventListener('pointercancel', up)
}

const HandSvg = () => (
  <svg width="44" height="52" viewBox="0 0 44 52" style={{ filter: 'drop-shadow(-2px 3px 3px rgba(92,68,52,.35))' }}>
    <path d="M17 4a4 4 0 018 0v18l3-1c3-1 6 1 6 4l1-1c3-1 6 1 6 4v14c0 7-5 12-12 12h-6c-5 0-8-3-11-8L6 33c-2-3 1-6 4-5l5 4z" fill="#FFF6E5" stroke="#4A3B32" strokeWidth="2.2" strokeLinejoin="round" />
  </svg>
)

/** Animated tapping hand cue (fades out once the player did the action). */
export function HandTap({ x, y }: { x: number; y: number }) {
  return (
    <div className="absolute pointer-events-none z-40" style={{ left: x - 14, top: y - 6 }}>
      <div style={{ animation: 'handTap 1s ease-in-out infinite' }}><HandSvg /></div>
    </div>
  )
}
export function HandDrag({ from, to }: { from: { x: number; y: number }; to: { x: number; y: number } }) {
  return (
    <div className="absolute pointer-events-none z-40" style={{
      left: 0, top: 0, ['--fx' as string]: `${from.x - 14}px`, ['--fy' as string]: `${from.y - 6}px`,
      ['--tx' as string]: `${to.x - 14}px`, ['--ty' as string]: `${to.y - 6}px`, animation: 'handDrag 1.8s ease-in-out infinite',
    }}>
      <HandSvg />
    </div>
  )
}

/** Warm golden lamp spotlight used by the Soft Lamp Hint. */
export function Spotlight({ x, y, r = 56 }: { x: number; y: number; r?: number }) {
  return (
    <div className="absolute pointer-events-none z-30" style={{
      left: x - r, top: y - r, width: r * 2, height: r * 2, borderRadius: '50%',
      background: 'radial-gradient(circle, rgba(255,214,102,.75) 0%, rgba(255,214,102,.35) 45%, rgba(255,214,102,0) 70%)',
      animation: 'glow 0.9s ease-in-out infinite',
    }} />
  )
}

export function Panel({ x, y, w, h, children, r = 22, tone = 'card' }: { x: number; y: number; w: number; h: number; children?: ReactNode; r?: number; tone?: 'card' | 'glass' }) {
  return (
    <div className={tone === 'card' ? '' : 'glass'} style={{
      position: 'absolute', left: x, top: y, width: w, height: h, borderRadius: r,
      background: tone === 'card' ? 'var(--card)' : undefined,
      boxShadow: tone === 'card' ? '-4px 6px 16px var(--shadow), inset 0 0 0 3px rgba(217,166,108,.35)' : undefined,
    }}>{children}</div>
  )
}

/** Max number of undo steps kept per level. */
export const UNDO_MAX = 20
/** Push a snapshot on an undo stack, keeping at most UNDO_MAX entries. */
export const pushHist = <T,>(h: T[], v: T): T[] => [...h.slice(-(UNDO_MAX - 1)), v]

/**
 * Reports a snapshot through `onState` whenever `deps` change (never for the initial/restored state,
 * which is also safe under StrictMode's double effect).
 */
export function useAutoSave(onState: ((s: unknown) => void) | undefined, build: () => unknown, deps: unknown[]) {
  const init = useRef(deps)
  const cb = useRef(onState); cb.current = onState
  const bld = useRef(build); bld.current = build
  useEffect(() => {
    if (deps.every((d, i) => Object.is(d, init.current[i]))) return
    cb.current?.(bld.current())
  }, deps) // eslint-disable-line react-hooks/exhaustive-deps
}

/** Small "locked in place" tick shown on snapped items. */
export const LockTick = ({ right = 2, top = 2 }: { right?: number; top?: number }) => (
  <span className="absolute pointer-events-none anim-pop grid place-items-center rounded-full" style={{ right, top, width: 14, height: 14, background: 'var(--avocado)', border: '2px solid var(--card)' }}>
    <svg width="8" height="8" viewBox="0 0 12 12" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M2 6.5l2.6 2.6L10 3.4" /></svg>
  </span>
)
