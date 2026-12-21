import { useState } from 'react'
import { Modal } from '../ui'
import { CoinSvg, Icon, StarSvg } from '../Icons'
import { QUESTS } from '../../data/quests'
import { useSave } from '../../store'
import { sound } from '../../audio/soundEngine'

export function StickyNotesModal({ onClose }: { onClose: () => void }) {
  const { save, update } = useSave()
  const [scratch, setScratch] = useState<number | null>(null)
  const claim = (i: number) => {
    const q = QUESTS[i]
    if (save.stickyNotes.claimed[i] || save.stickyNotes.prog[i] < q.target) return
    sound.ui('pen_scratch'); sound.vibrate(15); setScratch(i)
    setTimeout(() => {
      update((s) => ({ ...s, coins: s.coins + q.reward, stickyNotes: { ...s.stickyNotes, claimed: s.stickyNotes.claimed.map((c, k) => (k === i ? true : c)) as [boolean, boolean, boolean] } }))
      setScratch(null)
    }, 450)
  }
  return (
    <Modal onClose={onClose}>
      <div className="flex flex-col gap-4 py-5 px-1">
        {QUESTS.map((q, i) => {
          const p = Math.min(q.target, save.stickyNotes.prog[i]), done = p >= q.target, claimed = save.stickyNotes.claimed[i]
          return (
            <button key={i} onClick={() => claim(i)} className="relative flex items-center gap-4 px-5 py-4 text-left round-btn"
              style={{ background: q.color, transform: `rotate(${[-2, 1.5, -1][i]}deg)`, borderRadius: 6, boxShadow: '-3px 6px 10px var(--shadow)', color: '#4A3B32', opacity: claimed ? 0.55 : 1 }}>
              <span className="absolute left-1/2 -top-2" style={{ width: 20, height: 20, borderRadius: '50%', background: 'radial-gradient(circle at 35% 30%, #F26B6B, #B03030)', transform: 'translateX(-50%)', boxShadow: '0 2px 3px rgba(0,0,0,.3)' }} />
              <span className="grid place-items-center rounded-2xl" style={{ width: 46, height: 46, background: 'rgba(255,255,255,.6)' }}>
                {q.icon === 'star' ? <StarSvg size={28} /> : q.icon === 'coin' ? <CoinSvg size={28} /> : <Icon n="puzzle" size={28} />}
              </span>
              <span className="flex-1">
                <span className="block h-3 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,.65)' }}><span className="block h-full rounded-full" style={{ width: `${(p / q.target) * 100}%`, background: 'var(--avocado)', transition: 'width .4s' }} /></span>
                <span className="block mt-1 font-black text-[13px] tabular-nums">{p}/{q.target}</span>
              </span>
              <span className="flex items-center gap-1 font-black">{done && !claimed ? <span className="breathe grid place-items-center rounded-full" style={{ width: 34, height: 34, background: 'var(--avocado)', color: '#fff' }}><Icon n="check" size={20} /></span> : <><CoinSvg size={18} />{q.reward}</>}</span>
              {(claimed || scratch === i) && (
                <svg className="absolute inset-0 pointer-events-none" width="100%" height="100%" preserveAspectRatio="none" viewBox="0 0 100 100">
                  <path d="M4 52 Q 20 40 36 54 T 70 50 T 96 48" fill="none" stroke="#4A3B32" strokeWidth="2.2" vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeDasharray="200" strokeDashoffset={scratch === i ? 200 : 0} style={{ animation: scratch === i ? 'none' : undefined, transition: 'stroke-dashoffset .45s' }} ref={(el) => { if (el && scratch === i) requestAnimationFrame(() => { el.style.strokeDashoffset = '0' }) }} />
                </svg>
              )}
            </button>
          )
        })}
      </div>
    </Modal>
  )
}
