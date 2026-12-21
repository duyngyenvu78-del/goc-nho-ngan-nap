import { useRef, useState } from 'react'
import { Modal } from '../ui'
import { CoinSvg, Icon } from '../Icons'
import { useSave } from '../../store'
import { todayStr } from '../../services/storage'
import { sound } from '../../audio/soundEngine'

export function ParcelModal({ onClose }: { onClose: () => void }) {
  const { save, update } = useSave()
  const claimedToday = save.parcelDate === todayStr()
  const [cut, setCut] = useState(claimedToday ? 1 : 0)
  const [reward, setReward] = useState<{ coins: number; hint: boolean } | null>(null)
  const tape = useRef<HTMLDivElement>(null)
  const opened = cut >= 1

  const open = () => {
    sound.ui('tape_slice'); sound.vibrate([20, 30, 20]); setCut(1)
    const hint = Math.random() < 0.3
    const r = { coins: 40 + Math.floor(Math.random() * 61), hint }
    setReward(r)
    update((s) => ({ ...s, parcelDate: todayStr(), coins: s.coins + r.coins, hints: s.hints + (r.hint ? 1 : 0) }))
  }
  const onDown = (e: React.PointerEvent) => {
    if (opened) return
    e.preventDefault()
    const rect = tape.current!.getBoundingClientRect(); const sx = e.clientX
    const mv = (ev: PointerEvent) => setCut(Math.max(0, Math.min(0.99, Math.abs(ev.clientX - sx) / (rect.width * 0.8))))
    const up = (ev: PointerEvent) => {
      window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up)
      if (Math.abs(ev.clientX - sx) >= rect.width * 0.7) open(); else setCut(0)
    }
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up)
  }
  return (
    <Modal onClose={onClose}>
      <div className="flex flex-col items-center gap-4 pt-6 pb-2" style={{ minHeight: 280 }}>
        <div className="relative" style={{ width: 220, height: 200 }}>
          <svg viewBox="0 0 220 200" width="220" height="200" style={{ overflow: 'visible', filter: 'drop-shadow(-4px 8px 8px var(--shadow))' }}>
            <path d="M20 70L110 110 200 70 200 160 110 195 20 160z" fill="#D9A06F" stroke="#A8744A" strokeWidth="3" strokeLinejoin="round" />
            <path d="M110 110v85" stroke="#A8744A" strokeWidth="3" />
            <g style={{ transformOrigin: '110px 70px', transition: 'transform .5s cubic-bezier(.3,1.4,.5,1)', transform: opened ? 'rotateX(110deg)' : 'none' }}>
              <path d="M20 70L110 30 200 70 110 110z" fill="#E6B88A" stroke="#A8744A" strokeWidth="3" strokeLinejoin="round" />
            </g>
            {!opened && <path d="M60 50L150 90" stroke="#FFF1C9" strokeWidth="14" strokeLinecap="round" opacity=".92" />}
            {!opened && cut > 0 && <path d="M60 50L150 90" stroke="#4A3B32" strokeWidth="3" strokeDasharray="4 6" strokeLinecap="round" style={{ clipPath: `inset(0 ${100 - cut * 100}% 0 0)` }} />}
            {!claimedToday && !opened && <circle cx="196" cy="32" r="10" fill="#F26B6B" stroke="#fff" strokeWidth="3" />}
          </svg>
          {!opened && <div ref={tape} onPointerDown={onDown} className="absolute" style={{ left: 30, top: 20, width: 160, height: 110, touchAction: 'none', cursor: 'crosshair' }} />}
          {opened && reward && (
            <div className="absolute left-1/2 -translate-x-1/2 flex items-center gap-2 font-black text-xl px-4 py-2 rounded-full anim-pop" style={{ top: 46, background: 'var(--card)', boxShadow: '-2px 4px 10px var(--shadow)' }}>
              <CoinSvg size={26} />+{reward.coins}{reward.hint && <Icon n="bulb" size={24} style={{ color: '#E8A21A' }} />}
            </div>
          )}
        </div>
        {opened && <button onClick={onClose} className="pill-3d grid place-items-center" style={{ width: 120, height: 52 }}><Icon n="check" size={28} /></button>}
        {!opened && <div className="text-[13px] font-bold opacity-60">↔</div>}
      </div>
    </Modal>
  )
}
