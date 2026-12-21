import { Modal } from '../ui'
import { Icon } from '../Icons'
import { AutoReturnHome } from '../AutoReturnHome'
import { sound } from '../../audio/soundEngine'

interface Props {
  busy: boolean
  /** false when offline and ads can't be shown */
  adsOk: boolean
  onContinue: () => void
  onSkip: () => void
  onReplay: () => void
  onHome: () => void
}

/** Non-punishing "time's up": the board stays frozen underneath; nothing is lost. */
export function TimeUpModal({ busy, adsOk, onContinue, onSkip, onReplay, onHome }: Props) {
  const off = busy || !adsOk
  return (
    <Modal noClose>
      <div className="flex flex-col items-center gap-3 pt-1 text-center">
        <div style={{ animation: 'floaty 3s ease-in-out infinite' }}><Icon n="timer" size={46} style={{ color: '#E8A21A' }} /></div>
        <div className="font-black text-[22px] leading-tight">Hết Giờ Rồi!</div>
        <div className="font-bold text-[13px] opacity-70">Bài của bé vẫn còn nguyên, không mất gì cả.</div>
        <div className="flex flex-col gap-2.5 w-full mt-1">
          <button disabled={off} onClick={() => { sound.ui('pop_up'); onContinue() }} className="pill-3d text-[18px] w-full flex items-center justify-center gap-2" style={{ height: 58 }}>
            +45 giây • Chơi tiếp (Ads) <Icon n="ad" size={20} style={{ color: '#fff' }} />
          </button>
          <button disabled={off} onClick={() => { sound.ui('pop_up'); onSkip() }} className="w-full rounded-full font-black text-[15px] flex items-center justify-center gap-2"
            style={{ height: 46, background: 'var(--slot)', color: 'var(--ink)', opacity: off ? 0.5 : 1 }}>
            Qua màn luôn (Ads) <Icon n="ad" size={16} />
          </button>
          {!adsOk && <div className="font-bold text-[12px] opacity-70">Cần kết nối mạng để xem quảng cáo.</div>}
          <button disabled={busy} onClick={() => { sound.ui('click_rotate'); onReplay() }} className="font-bold text-[13px] underline opacity-70 py-1">Chơi lại màn này</button>
          <div className="flex justify-center"><AutoReturnHome onHome={onHome} /></div>
        </div>
      </div>
    </Modal>
  )
}
