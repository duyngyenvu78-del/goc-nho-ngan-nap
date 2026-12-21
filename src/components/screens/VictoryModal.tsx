import { useEffect, useState } from 'react'
import { Modal } from '../ui'
import { CoinSvg, Icon, StarJar, StarSvg } from '../Icons'
import { MAX_STARS } from '../../data/levels'
import { useSave } from '../../store'
import { sound } from '../../audio/soundEngine'
import { adService } from '../../services/adService'
import type { WinResult } from './GameBoard'

interface Props {
  result: WinResult; mystery?: boolean; canMystery: boolean; isLast: boolean
  onX2: () => void; onNext: () => void; onHome: () => void; onReplay: () => void; onMystery: () => void
}

export function VictoryModal({ result, mystery, canMystery, isLast, onX2, onNext, onHome, onReplay, onMystery }: Props) {
  const { save } = useSave()
  const [doubled, setDoubled] = useState(false)
  const [count, setCount] = useState(0)
  const total = result.coins * (doubled ? 2 : 1)
  useEffect(() => {
    sound.ui('pop_up')
    if (!mystery) [0, 1, 2].filter((i) => i < result.stars).forEach((i) => setTimeout(() => sound.ui('snap', 'glass'), 350 + i * 350))
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    let v = count; const id = setInterval(() => { v = Math.min(total, v + Math.max(1, Math.ceil((total - v) / 6))); setCount(v); if (v >= total) clearInterval(id) }, 40)
    return () => clearInterval(id)
  }, [total]) // eslint-disable-line react-hooks/exhaustive-deps
  const x2 = async () => { if (doubled) return; if (await adService.showRewarded()) { setDoubled(true); onX2(); sound.ui('win_chime') } }
  return (
    <Modal noClose wide>
      <div className="flex flex-col items-center gap-4 pt-1">
        <div className="relative flex items-end justify-center gap-5" style={{ height: 118 }}>
          {mystery ? (
            <div className="anim-pop"><svg width="86" height="86" viewBox="0 0 70 70"><rect x="8" y="26" width="54" height="40" rx="5" fill="#B68CDB" stroke="#7B5C9B" strokeWidth="2.5" /><rect x="5" y="18" width="60" height="14" rx="4" fill="#CBA9E8" stroke="#7B5C9B" strokeWidth="2.5" /><rect x="31" y="18" width="8" height="48" fill="#FFF6E5" /></svg></div>
          ) : (
            <>
              <div className="flex gap-1 items-end">
                {[0, 1, 2].map((i) => (
                  <div key={i} style={{ animation: i < result.stars ? `dropStar .6s ${0.3 + i * 0.35}s both` : undefined, marginBottom: i === 1 ? 10 : 0, opacity: i < result.stars ? undefined : 1 }}>
                    <StarSvg size={i === 1 ? 62 : 50} filled={i < result.stars} />
                  </div>
                ))}
              </div>
              <div style={{ animation: 'floaty 3s ease-in-out infinite' }}><StarJar ratio={(save.stars) / MAX_STARS} size={44} /></div>
            </>
          )}
        </div>
        <div className="flex items-center gap-2 font-black text-[28px] tabular-nums"><CoinSvg size={34} />+{count}
          {result.speedBonus && <span className="grid place-items-center rounded-full text-white text-[12px] px-2 h-6" style={{ background: 'var(--peach)' }}>x2 <Icon n="timer" size={14} /></span>}
        </div>
        <div className="flex flex-col gap-3 w-full items-center">
          <button disabled={doubled || !adService.canShowRewarded()} onClick={x2} className="pill-3d peach flex items-center justify-center gap-2 text-[17px] w-full" style={{ height: 54 }}>
            <Icon n="ad" size={22} />{doubled ? 'x2 ✓' : 'x2 Xu (Ads)'}
          </button>
          <button onClick={onNext} className="pill-3d breathe flex items-center justify-center gap-2 text-[19px] w-full" style={{ height: 62 }}>
            {isLast && !mystery ? <Icon n="home" size={26} /> : <>MÀN TIẾP THEO <Icon n="next" size={22} /></>}
          </button>
        </div>
        <div className="flex gap-3">
          <button onClick={onHome} aria-label="home" className="glass round-btn rounded-full grid place-items-center" style={{ width: 46, height: 46 }}><Icon n="home" size={22} /></button>
          {!mystery && <button onClick={onReplay} aria-label="replay" className="glass round-btn rounded-full grid place-items-center" style={{ width: 46, height: 46 }}><Icon n="reset" size={22} /></button>}
          {canMystery && (
            <button onClick={onMystery} aria-label="mystery" className="round-btn rounded-full grid place-items-center breathe" style={{ width: 46, height: 46, background: '#B68CDB', color: '#fff', boxShadow: '0 4px 0 #7B5C9B' }}>
              <svg width="26" height="26" viewBox="0 0 70 70"><rect x="8" y="26" width="54" height="40" rx="5" fill="#fff" /><rect x="5" y="18" width="60" height="14" rx="4" fill="#fff" opacity=".8" /><rect x="31" y="18" width="8" height="48" fill="#B68CDB" /></svg>
            </button>
          )}
        </div>
      </div>
    </Modal>
  )
}
