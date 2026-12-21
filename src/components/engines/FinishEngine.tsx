import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react'
import type { EngineHandle, EngineProps, FinishStage } from '../../types/game'
import { sound } from '../../audio/soundEngine'
import { ItemSprite } from '../ItemSprite'
import { clamp } from '../../rng'
import { HandDrag, trackPointer, useAutoSave } from './shared'

/** Finishing actions: zip suitcase, switch lamp, close door, close trunk. One progress value 0..1. */
export const FinishEngine = forwardRef<EngineHandle, EngineProps<FinishStage>>(function FinishEngine(props, ref) {
  const { stage, toLocal, scale, onProgress, onDone, locked, tutorial, initial, onState } = props
  const d0 = initial as { p?: unknown; finished?: unknown } | undefined
  const p0r = typeof d0?.p === 'number' && d0.p >= 0 && d0.p <= 1 ? d0.p : 0
  const [p, setP] = useState(p0r)
  const [finished, setFinished] = useState(p0r >= 1 && d0?.finished === true)
  const restoredRef = useRef(false)
  const [rest, setRest] = useState(p0r) // value at the last release: the part worth saving
  useAutoSave(onState, () => ({ p: rest, finished }), [rest, finished])
  const pRef = useRef(0); pRef.current = p
  const v = stage.variant

  useEffect(() => {
    onProgress(0, 1)
    if (p0r >= 1 && d0?.finished === true && !restoredRef.current) { restoredRef.current = true; onProgress(1, 1); setTimeout(onDone, 400) } // restored a finished action
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const finish = () => {
    if (finished) return
    setFinished(true); setP(1); setRest(1); onProgress(1, 1)
    if (v === 'zip') sound.ui('tape_slice'); else if (v === 'lamp') sound.ui('click_rotate'); else sound.material(v === 'trunk' ? 'metal' : 'wood')
    sound.vibrate(25); setTimeout(onDone, 700)
  }

  useImperativeHandle(ref, () => ({ undo: () => {}, reset: () => { setP(0); setRest(0); setFinished(false) }, hint: () => finish() }))

  const grab = (axis: 'x' | 'y', sign: 1 | -1, len: number, e: React.PointerEvent) => {
    if (locked || finished) return
    e.preventDefault(); e.stopPropagation()
    const s = toLocal(e.clientX, e.clientY); const p0 = pRef.current
    trackPointer(e, toLocal, scale, {
      move: (pt) => {
        const d = (axis === 'x' ? pt.x - s.x : pt.y - s.y) * sign
        const np = clamp(p0 + d / len, 0, 1); setP(np); sound.swish()
        if (np >= 0.96) finish()
      },
      end: () => { if (pRef.current >= 0.9) finish(); else setRest(pRef.current) },
    })
  }

  if (v === 'zip') {
    const xh = 56 + p * 250, gapMax = 54, gR = gapMax * (1 - p)
    return (
      <div className="absolute inset-0">
        <svg viewBox="0 0 360 560" className="absolute inset-0" width="360" height="560">
          <ellipse cx="180" cy="470" rx="140" ry="14" fill="rgba(92,68,52,.18)" />
          <path d={`M60 262 L60 154 Q60 126 88 126 L272 126 Q300 126 300 154 L300 ${262 - gR} L${xh - 20} 262 Z`} fill="#FF9E7D" stroke="#C9704F" strokeWidth="3" />
          <path d={`M60 262 L60 372 Q60 400 88 400 L272 400 Q300 400 300 372 L300 ${262 + gR} L${xh - 20} 262 Z`} fill="#F28A68" stroke="#C9704F" strokeWidth="3" />
          <path d={`M${xh - 20} 262 L300 ${262 - gR} L300 ${262 + gR} Z`} fill="#4A3B32" />
          {p < 1 && <g>
            <circle cx={(xh + 300) / 2} cy="262" r="9" fill="#FFD166" /><rect x={(xh + 290) / 2 + 40} y={262 - gR * 0.6 - 10} width="22" height="14" rx="4" fill="#6BBF7A" transform="rotate(-8)" />
            <circle cx={(xh + 300) / 2 + 30} cy={262 - gR * 0.3} r="7" fill="#5DB7DE" />
          </g>}
          <rect x="108" y="126" width="16" height="274" fill="#C9704F" opacity=".25" /><rect x="236" y="126" width="16" height="274" fill="#C9704F" opacity=".25" />
          <path d="M150 126v-22a14 14 0 0114-14h32a14 14 0 0114 14v22" fill="none" stroke="#8A5A3C" strokeWidth="10" strokeLinecap="round" />
          {Array.from({ length: Math.floor((xh - 56) / 9) }, (_, i) => <rect key={i} x={58 + i * 9} y={i % 2 ? 258 : 262} width="6" height="5" rx="1.5" fill="#FFF6E5" />)}
          <g transform={`translate(${xh} 262)`}><rect x="-14" y="-12" width="28" height="24" rx="8" fill="#FFD166" stroke="#B58B3E" strokeWidth="2.5" /><circle cx="0" cy="0" r="4" fill="#B58B3E" /></g>
        </svg>
        <div className="absolute" onPointerDown={(e) => grab('x', 1, 250, e)} style={{ left: xh - 40, top: 262 - 40, width: 80, height: 80, touchAction: 'none', borderRadius: 40 }} />
        {!tutorial.clean && p === 0 && <HandDrag from={{ x: 62, y: 262 }} to={{ x: 300, y: 262 }} />}
      </div>
    )
  }

  if (v === 'lamp') {
    const on = p >= 1
    return (
      <div className="absolute inset-0">
        <svg viewBox="0 0 360 560" className="absolute inset-0" width="360" height="560">
          <defs><radialGradient id="cone" cx="50%" cy="0%" r="90%"><stop offset="0" stopColor="#FFE9A8" stopOpacity=".95" /><stop offset="1" stopColor="#FFE9A8" stopOpacity="0" /></radialGradient></defs>
          <polygon points="140,190 220,190 340,500 20,500" fill="url(#cone)" style={{ opacity: on ? 1 : 0, transition: 'opacity .6s' }} />
          <ellipse cx="180" cy="470" rx="90" ry="16" fill="#8A5A3C" /><ellipse cx="180" cy="462" rx="90" ry="14" fill="#C98F63" />
          <path d="M180 460L132 330L206 210" fill="none" stroke="#8E98A4" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="132" cy="330" r="10" fill="#C9CFD6" /><path d="M130 196l78-60 62 76z" fill={on ? '#FFD166' : '#E8B94F'} stroke="#B58B3E" strokeWidth="3" strokeLinejoin="round" style={{ transition: 'fill .4s' }} />
          {on && <ellipse cx="206" cy="214" rx="36" ry="10" fill="#FFF6D0" />}
        </svg>
        <button aria-label="switch" onPointerDown={(e) => { e.preventDefault(); if (!locked && !finished) { setP(1); finish() } }}
          className="absolute grid place-items-center rounded-full breathe" style={{ left: 142, top: 440, width: 76, height: 76, background: on ? '#6BBF7A' : '#FF9E7D', boxShadow: '0 6px 0 rgba(0,0,0,.18), -3px 10px 16px var(--shadow)', touchAction: 'none' }}>
          <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round"><path d="M12 3v8" /><path d="M6.3 6.8a8 8 0 1011.4 0" /></svg>
        </button>
        {!on && <div className="absolute pointer-events-none" style={{ inset: 0, background: 'rgba(25,28,48,.28)' }} />}
      </div>
    )
  }

  if (v === 'door') {
    const ang = (1 - p) * 78
    return (
      <div className="absolute inset-0" style={{ perspective: 900 }}>
        <div className="absolute" style={{ left: 50, top: 50, width: 260, height: 420, borderRadius: 24, background: '#EAF3F5', boxShadow: 'inset 0 0 0 6px #C9D6DA, -5px 8px 18px var(--shadow)', overflow: 'hidden' }}>
          <div className="absolute inset-0" style={{ background: 'radial-gradient(circle at 50% 10%, #fff 0%, #DCEBEF 70%)' }} />
          {[96, 196, 296].map((y) => <div key={y} className="absolute" style={{ left: 12, right: 12, top: y, height: 8, borderRadius: 4, background: '#B7C9CF' }} />)}
          {['milk', 'apple', 'cheese', 'tomato', 'bread', 'carrot'].map((k, i) => (
            <div key={k} className="absolute" style={{ left: 24 + (i % 3) * 78, top: i < 3 ? 40 : 142 }}><ItemSprite k={k} c="#F26B6B" h={52} /></div>
          ))}
        </div>
        <div className="absolute" style={{ left: 50, top: 50, width: 260, height: 420, transformOrigin: 'left center', transform: `rotateY(${-ang}deg)`, transformStyle: 'preserve-3d', borderRadius: 24,
          background: 'linear-gradient(135deg,#F7FBFC,#D9E6EA)', boxShadow: '-6px 10px 20px rgba(0,0,0,.18), inset 0 0 0 5px #fff', touchAction: 'none' }}
          onPointerDown={(e) => grab('x', 1, 150, e)}>
          <div className="absolute" style={{ right: 18, top: 150, width: 14, height: 120, borderRadius: 7, background: '#AEBBC2', boxShadow: 'inset 0 0 0 2px #8E9CAA' }} />
          <div className="absolute" style={{ left: 22, top: 40, width: 40, height: 14, borderRadius: 7, background: '#6BBF7A' }} />
        </div>
        {!tutorial.clean && p === 0 && <HandDrag from={{ x: 80, y: 260 }} to={{ x: 250, y: 260 }} />}
      </div>
    )
  }

  // trunk
  const ang = (1 - p) * 150
  return (
    <div className="absolute inset-0" style={{ perspective: 900 }}>
      <svg viewBox="0 0 360 560" className="absolute inset-0" width="360" height="560">
        <ellipse cx="180" cy="478" rx="150" ry="14" fill="rgba(92,68,52,.2)" />
        <rect x="26" y="236" width="308" height="214" rx="32" fill="#5DB7DE" stroke="#3F8DB5" strokeWidth="3" />
        <rect x="46" y="244" width="268" height="150" rx="14" fill="#2F3A4A" />
        <rect x="40" y="410" width="280" height="26" rx="10" fill="#C9CFD6" stroke="#8E98A4" strokeWidth="2" />
        <circle cx="64" cy="432" r="16" fill="#4A3B32" /><circle cx="296" cy="432" r="16" fill="#4A3B32" />
        <rect x="52" y="420" width="38" height="12" rx="4" fill="#FFD166" /><rect x="270" y="420" width="38" height="12" rx="4" fill="#F26B6B" />
        <path d="M76 250h208v10H76z" fill="#1F2430" opacity=".4" />
      </svg>
      {[['box', '#C98F63', 62], ['tin', '#6BBF7A', 130], ['bear', '#F59BC0', 200], ['ball', '#FFD166', 252]].map(([k, c, x]) => (
        <div key={k as string} className="absolute" style={{ left: x as number, top: 316 }}><ItemSprite k={k as string} c={c as string} h={64} /></div>
      ))}
      <div className="absolute" style={{ left: 38, top: 238, width: 284, height: 156, transformOrigin: 'top center', transform: `rotateX(${ang}deg)`, transformStyle: 'preserve-3d', touchAction: 'none' }}
        onPointerDown={(e) => grab('y', 1, 170, e)}>
        <div className="absolute inset-0" style={{ borderRadius: '16px 16px 24px 24px', background: 'linear-gradient(#7CC6EA,#5DB7DE)', boxShadow: 'inset 0 0 0 4px #3F8DB5, 0 8px 16px rgba(0,0,0,.2)', backfaceVisibility: 'visible' }}>
          <div className="absolute" style={{ left: 112, bottom: 18, width: 60, height: 14, borderRadius: 7, background: '#3F8DB5' }} />
          <div className="absolute" style={{ left: 24, top: 22, right: 24, height: 34, borderRadius: 12, background: 'rgba(255,255,255,.35)' }} />
        </div>
      </div>
      {!tutorial.clean && p === 0 && <HandDrag from={{ x: 180, y: 170 }} to={{ x: 180, y: 330 }} />}
    </div>
  )
})
