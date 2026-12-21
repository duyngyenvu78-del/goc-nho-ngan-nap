import { Modal, ResumeBadge } from '../ui'
import { useDrafts } from '../../services/drafts'
import { Icon, StarSvg } from '../Icons'
import { ItemSprite } from '../ItemSprite'
import { LEVELS, chapterOf } from '../../data/levels'
import { useSave } from '../../store'
import { sound } from '../../audio/soundEngine'

const CH_BG = ['linear-gradient(160deg,#F3DDBE,#E8C79A)', 'linear-gradient(160deg,#D9F1E4,#F4FBEF)', 'linear-gradient(160deg,#E3EFC9,#F3E6C8)']

export function PolaroidAlbum({ onClose, onPick }: { onClose: () => void; onPick: (id: number) => void }) {
  const { save } = useSave()
  const drafts = useDrafts()
  return (
    <Modal onClose={onClose} wide>
      <div className="flex items-center gap-1.5 pr-9 font-bold text-[11.5px]" style={{ color: 'var(--muted)' }}><ItemSprite k="sponge" w={20} h={14} />= màn có lau dọn (dùng dụng cụ lau bạn đã chọn ở Góc Trang Trí)</div>
      <div className="grid grid-cols-3 gap-x-3 gap-y-5 pt-6 pb-2" style={{ maxHeight: '70vh', overflowY: 'auto' }}>
        {LEVELS.map((lv, i) => {
          const stars = save.best[lv.id] ?? 0, cleared = stars > 0, locked = lv.id > save.current
          return (
            <button key={lv.id} disabled={locked} onClick={() => { sound.ui('pop_up'); onPick(lv.id) }} className="relative text-left round-btn"
              style={{ transform: `rotate(${((i * 7) % 9) - 4}deg)`, opacity: locked ? 0.75 : 1 }}>
              <span className="absolute left-1/2 -top-2 -translate-x-1/2 z-10" style={{ width: 34, height: 12, background: 'rgba(255,214,102,.8)', borderRadius: 2, transform: 'translateX(-50%) rotate(-3deg)' }} />
              <div className="bg-white p-1.5 pb-1" style={{ borderRadius: 4, boxShadow: '-3px 5px 10px var(--shadow)', outline: lv.id === save.current ? '3px solid var(--avocado)' : 'none' }}>
                <div className="grid place-items-center relative overflow-hidden" style={{ height: 66, background: CH_BG[chapterOf(lv.id) - 1], filter: cleared ? 'none' : 'grayscale(1) contrast(.9)' }}>
                  <ItemSprite k={lv.cover} c="#6BBF7A" h={44} w={52} />
                  {locked && <div className="absolute inset-0 grid place-items-center" style={{ background: 'rgba(70,60,55,.35)', color: '#fff' }}><Icon n="lock" size={22} /></div>}
                </div>
                <div className="text-center font-black text-[12px] leading-5" style={{ color: '#4A3B32', fontFamily: 'inherit' }}>{lv.id}</div>
                {lv.tags.includes('CLEAN') && <span title="Màn có lau dọn: dùng dụng cụ lau" className="absolute grid place-items-center rounded-full" style={{ left: 2, bottom: 2, width: 22, height: 22, background: '#fff', boxShadow: '0 1px 4px rgba(0,0,0,.25)' }}><ItemSprite k="sponge" w={17} h={13} /></span>}
                {drafts[lv.id] && !locked && <ResumeBadge className="absolute" style={{ left: 4, top: 4, fontSize: 9, padding: '3px 6px' }} />}
              </div>
              {cleared && (
                <div className="absolute grid place-items-center rounded-full anim-pop" style={{ right: -6, bottom: -6, width: 30, height: 30, background: 'radial-gradient(circle at 35% 30%, #F26B6B, #C0392B)', boxShadow: '0 2px 4px rgba(0,0,0,.3), inset 0 0 0 2px rgba(255,255,255,.3)' }}>
                  <span className="font-black text-white text-[12px] flex items-center"><StarSvg size={9} />{stars}</span>
                </div>
              )}
            </button>
          )
        })}
      </div>
    </Modal>
  )
}
