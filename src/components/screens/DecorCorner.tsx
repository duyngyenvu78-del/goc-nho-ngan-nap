import { useState } from 'react'
import { Modal } from '../ui'
import { CoinSvg, Icon } from '../Icons'
import { ItemSprite } from '../ItemSprite'
import { DECOR, type DecorItem } from '../../data/decor'
import { BackgroundScene } from '../BackgroundScene'
import { useSave } from '../../store'
import { sound } from '../../audio/soundEngine'
import { adService } from '../../services/adService'

function Preview({ d }: { d: DecorItem }) {
  if (d.kind === 'desk') return <div className="relative w-full h-full overflow-hidden rounded-2xl"><BackgroundScene chapter={1} desk={d.id} /></div>
  if (d.kind === 'tool') return <ItemSprite k={d.sprite!} w={64} h={56} />
  return <Icon n={d.asmrId === 'rain' ? 'bolt' : 'heart'} size={38} style={{ color: d.asmrId === 'rain' ? '#5DB7DE' : '#F59BC0' }} />
}
const RAIN = (
  <svg viewBox="0 0 64 64" width="52" height="52"><path d="M18 36a10 10 0 010-20 14 14 0 0126 3 9 9 0 011 17z" fill="#C9D6E3" stroke="#8FA3B8" strokeWidth="2.5" strokeLinejoin="round" /><path d="M20 44l-3 8M32 44l-3 8M44 44l-3 8" stroke="#5DB7DE" strokeWidth="3.5" strokeLinecap="round" /></svg>
)
const BOX = (
  <svg viewBox="0 0 64 64" width="52" height="52"><rect x="10" y="26" width="44" height="26" rx="6" fill="#F59BC0" stroke="#C9709A" strokeWidth="2.5" /><path d="M10 26l6-10h32l6 10z" fill="#FFD0E2" stroke="#C9709A" strokeWidth="2.5" strokeLinejoin="round" /><path d="M42 20c4-6 8-4 6 0" stroke="#C9709A" strokeWidth="2.5" fill="none" /><circle cx="32" cy="40" r="5" fill="#fff" /></svg>
)

export function DecorCorner({ onClose }: { onClose: () => void }) {
  const { save, update } = useSave()
  const [tip, setTip] = useState(false)
  const owned = (id: string) => save.unlockedDecor.includes(id)
  const equip = (d: DecorItem) => {
    update((s) => ({ ...s, equipped: { ...s.equipped, [d.kind]: d.id } }))
    if (d.kind === 'asmr') sound.setAmbience(d.asmrId ?? null)
    sound.ui('click_rotate')
  }
  const buy = (d: DecorItem) => {
    if (save.coins < d.price) { setTip(true); setTimeout(() => setTip(false), 900); sound.material('soft'); return }
    update((s) => ({ ...s, coins: s.coins - d.price, unlockedDecor: [...s.unlockedDecor, d.id], equipped: { ...s.equipped, [d.kind]: d.id } }))
    if (d.kind === 'asmr') sound.setAmbience(d.asmrId ?? null)
    sound.ui('snap', 'glass')
  }
  const adUnlock = async (d: DecorItem) => {
    if (await adService.showRewarded()) update((s) => ({ ...s, unlockedDecor: [...s.unlockedDecor, d.id], equipped: { ...s.equipped, [d.kind]: d.id } }))
  }
  return (
    <Modal onClose={onClose} wide>
      <div className="flex items-center gap-1.5 mb-3 pr-9"><CoinSvg size={22} /><span className="font-black text-lg tabular-nums" style={{ animation: tip ? 'shake .3s' : undefined, color: tip ? '#F26B6B' : undefined }}>{save.coins}</span></div>
      {(['desk', 'tool', 'asmr'] as const).map((kind) => (
        <div key={kind} className="mb-4">
          <div className="flex items-center gap-2 mb-2 opacity-70" style={{ color: 'var(--ink)' }}>
            <Icon n={kind === 'desk' ? 'album' : kind === 'tool' ? 'reset' : 'sound'} size={18} />
          </div>
          <div className="grid grid-cols-3 gap-2.5">
            {DECOR.filter((d) => d.kind === kind).map((d) => {
              const has = owned(d.id), on = save.equipped[kind] === d.id
              return (
                <div key={d.id} className="relative flex flex-col items-center gap-1.5 rounded-2xl p-2" style={{ background: 'var(--slot)', outline: on ? '3px solid var(--avocado)' : 'none' }}>
                  <button onClick={() => (has ? equip(d) : buy(d))} className="round-btn grid place-items-center w-full" style={{ height: 70 }}>
                    {d.id === 'asmr_rain' ? RAIN : d.id === 'asmr_music' ? BOX : d.id === 'asmr_none' ? <Icon n="mute" size={34} /> : <Preview d={d} />}
                  </button>
                  {has ? (
                    <span className="grid place-items-center rounded-full" style={{ height: 26, width: 26, background: on ? 'var(--avocado)' : 'transparent', color: on ? '#fff' : 'var(--muted)' }}><Icon n="check" size={16} /></span>
                  ) : (
                    <div className="flex items-center gap-1">
                      <button onClick={() => buy(d)} className="pill-3d flex items-center gap-1 px-2.5 text-[12px]" style={{ height: 26, boxShadow: '0 3px 0 var(--btn-edge)', opacity: save.coins >= d.price ? 1 : 0.6 }}><CoinSvg size={13} />{d.price}</button>
                      <button onClick={() => adUnlock(d)} disabled={!adService.canShowRewarded()} className="round-btn grid place-items-center rounded-full" style={{ width: 26, height: 26, background: 'var(--peach)', color: '#fff', opacity: adService.canShowRewarded() ? 1 : 0.4 }}><Icon n="ad" size={15} /></button>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      ))}
    </Modal>
  )
}
