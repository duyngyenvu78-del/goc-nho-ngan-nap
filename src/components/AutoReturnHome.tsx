import { useEffect, useRef, useState } from 'react'
import { Hourglass } from './Hourglass'
import { Icon } from './Icons'
import { adService } from '../services/adService'

const SECS = 15

/** Home button with a small flipping hourglass; auto-returns home after 15s of inactivity (not while an ad plays). Any tap resets it. */
export function AutoReturnHome({ onHome }: { onHome: () => void }) {
  const [left, setLeft] = useState(SECS)
  const [leaving, setLeaving] = useState(false)
  const leftRef = useRef(SECS)
  const cb = useRef(onHome); cb.current = onHome
  useEffect(() => {
    const reset = () => { leftRef.current = SECS; setLeft(SECS) }
    window.addEventListener('pointerdown', reset, true); window.addEventListener('keydown', reset, true)
    const id = setInterval(() => {
      if (document.hidden || adService.isPlaying) { reset(); return }
      leftRef.current -= 1; setLeft(leftRef.current)
      if (leftRef.current <= 0) { clearInterval(id); setLeaving(true); setTimeout(() => cb.current(), 380) }
    }, 1000)
    return () => { clearInterval(id); window.removeEventListener('pointerdown', reset, true); window.removeEventListener('keydown', reset, true) }
  }, [])
  return (
    <>
      <div className="flex items-center gap-1.5">
        <button onClick={onHome} aria-label="home" className="glass round-btn rounded-full grid place-items-center" style={{ width: 46, height: 46 }}><Icon n="home" size={22} /></button>
        <div className="flex items-center gap-0.5 font-black text-[12px] tabular-nums opacity-80" title="Tự về trang chủ" aria-label="auto-return">
          <Hourglass ratio={left / SECS} flips={Math.floor((SECS - left) / 5)} size={14} />{left}s
        </div>
      </div>
      {leaving && <div className="fixed inset-0 z-[150] anim-fade" style={{ background: 'var(--bg)', animationDuration: '.35s' }} />}
    </>
  )
}
