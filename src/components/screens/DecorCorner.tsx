import { useEffect, useRef, useState } from 'react'
import { Modal } from '../ui'
import { CoinSvg, Icon } from '../Icons'
import { ItemSprite } from '../ItemSprite'
import { FxBurst, fxShape } from '../FxBurst'
import { DECOR, KINDS, KIND_META, equippedOf, isOwned, usableAt, type DecorItem } from '../../data/decor'
import { BackgroundScene } from '../BackgroundScene'
import { useSave } from '../../store'
import { sound } from '../../audio/soundEngine'
import { adService } from '../../services/adService'
import { todayStr } from '../../services/storage'

const GIFT_PER_DAY = 3
const rnd = (a: number, b: number) => a + Math.floor(Math.random() * (b - a + 1))

const svg = (children: React.ReactNode) => <svg viewBox="0 0 64 64" width="52" height="52">{children}</svg>
const ART: Record<string, React.ReactNode> = {
  asmr_rain: svg(<><path d="M18 36a10 10 0 010-20 14 14 0 0126 3 9 9 0 011 17z" fill="#C9D6E3" stroke="#8FA3B8" strokeWidth="2.5" strokeLinejoin="round" /><path d="M20 44l-3 8M32 44l-3 8M44 44l-3 8" stroke="#5DB7DE" strokeWidth="3.5" strokeLinecap="round" /></>),
  asmr_music: svg(<><rect x="10" y="26" width="44" height="26" rx="6" fill="#F59BC0" stroke="#C9709A" strokeWidth="2.5" /><path d="M10 26l6-10h32l6 10z" fill="#FFD0E2" stroke="#C9709A" strokeWidth="2.5" strokeLinejoin="round" /><path d="M42 20c4-6 8-4 6 0" stroke="#C9709A" strokeWidth="2.5" fill="none" /><circle cx="32" cy="40" r="5" fill="#fff" /></>),
  asmr_ocean: svg(<><circle cx="32" cy="32" r="24" fill="#CDEFFA" stroke="#5DB7DE" strokeWidth="2.5" /><path d="M10 36c5-6 9-6 14 0s9 6 14 0 9-6 16 0" fill="none" stroke="#3E9BC9" strokeWidth="3.5" strokeLinecap="round" /><path d="M14 46c5-5 9-5 13 0s8 5 13 0 7-4 10-2" fill="none" stroke="#7FCDEB" strokeWidth="3" strokeLinecap="round" /><circle cx="44" cy="20" r="5" fill="#FFD166" /></>),
  asmr_forest: svg(<><path d="M8 54h48" stroke="#8A5A3C" strokeWidth="3" strokeLinecap="round" /><path d="M20 54V44M44 54V40" stroke="#8A5A3C" strokeWidth="3.5" /><path d="M20 12l-12 24h24z" fill="#6BBF7A" stroke="#3F8A4C" strokeWidth="2.5" strokeLinejoin="round" /><path d="M44 8L30 34h28z" fill="#8CD28F" stroke="#3F8A4C" strokeWidth="2.5" strokeLinejoin="round" /><path d="M30 24c3-6 9-4 9 0-3-2-6 0-9 0z" fill="#F2A93B" stroke="#B2701C" strokeWidth="1.5" /></>),
  asmr_tea: svg(<><path d="M12 28h34v10a14 14 0 01-14 14h-6A14 14 0 0112 38z" fill="#FFF6E5" stroke="#B58B3E" strokeWidth="2.5" strokeLinejoin="round" /><path d="M46 31h4a6 6 0 010 12h-5" fill="none" stroke="#B58B3E" strokeWidth="2.5" /><path d="M22 20c-3-4 3-6 0-10M32 20c-3-4 3-6 0-10" fill="none" stroke="#C9B48A" strokeWidth="2.5" strokeLinecap="round" /><path d="M16 34h26" stroke="#E8A56B" strokeWidth="3" strokeLinecap="round" /></>),
}

function Art({ d, previewing }: { d: DecorItem; previewing: boolean }) {
  if (d.kind === 'desk') return <div className="relative w-full h-full overflow-hidden rounded-2xl"><BackgroundScene chapter={1} desk={d.id} /></div>
  if (d.kind === 'tool') return <ItemSprite k={d.sprite!} w={64} h={56} />
  if (d.kind === 'fx') return (
    <div className="relative w-full h-full grid place-items-center">
      {fxShape(d.fxId!, 34)}
      {previewing && <FxBurst fx={d.fxId!} x={60} y={35} loop scale={0.8} />}
    </div>
  )
  if (d.id === 'asmr_none') return <Icon n="mute" size={34} />
  return <>{ART[d.id]}</>
}

type Gift = null | { stage: 'opening' } | { stage: 'done'; text: string; icon: string }

export function DecorCorner({ onClose }: { onClose: () => void }) {
  const { save, update } = useSave()
  const [tip, setTip] = useState(false)
  const [sel, setSel] = useState<string | null>(null)
  const [adBusy, setAdBusy] = useState(false)
  const [gift, setGift] = useState<Gift>(null)
  const saveRef = useRef(save); saveRef.current = save
  const sampleTimer = useRef<number>(0)

  const stopSample = () => {
    if (!sampleTimer.current) return
    clearTimeout(sampleTimer.current); sampleTimer.current = 0
    sound.setAmbience(equippedOf(saveRef.current, 'asmr').asmrId ?? null)
  }
  useEffect(() => stopSample, []) // eslint-disable-line react-hooks/exhaustive-deps

  const shake = () => { setTip(true); setTimeout(() => setTip(false), 900); sound.ui('wrong') }
  const afterEquip = (d: DecorItem) => { if (d.kind === 'asmr') { stopSample(); sound.setAmbience(d.asmrId ?? null) } }

  const equip = (d: DecorItem) => {
    update((s) => ({ ...s, equipped: { ...s.equipped, [d.kind]: d.id } }))
    afterEquip(d); sound.ui('click_rotate')
  }
  const tap = (d: DecorItem) => {
    setSel(d.id)
    if (isOwned(save, d.id)) { equip(d); return }
    sound.ui('pop_up')
    if (d.kind === 'asmr' && d.asmrId) { // 3-second taste of the sound
      stopSample(); sound.setAmbience(d.asmrId)
      sampleTimer.current = window.setTimeout(() => { sampleTimer.current = 0; sound.setAmbience(equippedOf(saveRef.current, 'asmr').asmrId ?? null) }, 3000)
    }
  }
  const buy = (d: DecorItem) => {
    if (save.coins < d.price) { shake(); return }
    update((s) => ({ ...s, coins: s.coins - d.price, unlockedDecor: [...s.unlockedDecor, d.id], equipped: { ...s.equipped, [d.kind]: d.id }, trial: { ...s.trial, [d.id]: 0 } }))
    afterEquip(d); sound.ui('snap', 'glass')
  }
  const watch = async (d: DecorItem) => {
    if (adBusy) return
    setAdBusy(true)
    const ok = await adService.showRewarded()
    setAdBusy(false)
    if (!ok) { shake(); return }
    if (d.adMode === 'trial') {
      update((s) => ({ ...s, trial: { ...s.trial, [d.id]: 1 }, equipped: { ...s.equipped, [d.kind]: d.id } }))
      afterEquip(d)
    } else {
      const n = (save.adProg[d.id] ?? 0) + 1
      if (n >= d.adNeed) {
        update((s) => ({ ...s, unlockedDecor: [...s.unlockedDecor, d.id], adProg: { ...s.adProg, [d.id]: n }, equipped: { ...s.equipped, [d.kind]: d.id } }))
        afterEquip(d)
      } else update((s) => ({ ...s, adProg: { ...s.adProg, [d.id]: n } }))
    }
    sound.ui('snap', 'glass')
  }

  // ---- Quà Bí Mật ----
  const used = save.gift.date === todayStr() ? save.gift.used : 0
  const left = GIFT_PER_DAY - used
  const openGift = async () => {
    if (adBusy || left <= 0 || gift) return
    setAdBusy(true)
    const ok = await adService.showRewarded()
    setAdBusy(false)
    if (!ok) { shake(); return }
    setGift({ stage: 'opening' }); sound.ui('click_rotate')
    const rare = DECOR.filter((d) => d.price >= 300 && !save.unlockedDecor.includes(d.id))
    const roll = Math.random()
    setTimeout(() => {
      const bump = (s: typeof save) => ({ date: todayStr(), used: (s.gift.date === todayStr() ? s.gift.used : 0) + 1 })
      if (roll < 0.25 && rare.length) {
        const d = rare[rnd(0, rare.length - 1)]
        update((s) => ({ ...s, gift: bump(s), trial: { ...s.trial, [d.id]: 3 }, equipped: { ...s.equipped, [d.kind]: d.id } }))
        afterEquip(d); setGift({ stage: 'done', icon: 'sparkle', text: `Dùng thử "${d.name}" trong 3 màn!` })
      } else if (roll < 0.5) {
        update((s) => ({ ...s, gift: bump(s), hints: s.hints + 1 }))
        setGift({ stage: 'done', icon: 'bulb', text: '+1 Đèn Gợi Ý' })
      } else {
        const n = rnd(40, 100)
        update((s) => ({ ...s, gift: bump(s), coins: s.coins + n }))
        setGift({ stage: 'done', icon: 'coin', text: `+${n} Xu` })
      }
      sound.ui('win_chime')
    }, 1100)
  }

  return (
    <Modal onClose={onClose} wide>
      <div className="flex items-center gap-1.5 mb-3 pr-9">
        <CoinSvg size={22} /><span className="font-black text-lg tabular-nums" style={{ animation: tip ? 'shake .3s' : undefined, color: tip ? '#F26B6B' : undefined }}>{save.coins}</span>
        <span className="ml-auto font-black text-[13px] opacity-70 flex items-center gap-1"><Icon n="bulb" size={15} />{save.hints}</span>
      </div>

      {/* Quà Bí Mật */}
      <div className="rounded-2xl p-3 mb-4 flex items-center gap-3" style={{ background: 'linear-gradient(135deg,#E9DBFA,#FFE3EE)', boxShadow: 'inset 0 0 0 2px rgba(182,140,219,.45)' }}>
        <div className="grid place-items-center shrink-0" style={{ width: 58, height: 58, animation: gift?.stage === 'opening' ? 'giftShake .5s ease-in-out infinite' : 'floaty 3s ease-in-out infinite' }}>
          {gift?.stage === 'done' ? (gift.icon === 'coin' ? <CoinSvg size={44} /> : <Icon n={gift.icon} size={42} style={{ color: '#B68CDB' }} />)
            : <svg width="56" height="56" viewBox="0 0 70 70"><rect x="8" y="26" width="54" height="40" rx="5" fill="#B68CDB" stroke="#7B5C9B" strokeWidth="2.5" /><rect x="5" y="18" width="60" height="14" rx="4" fill="#CBA9E8" stroke="#7B5C9B" strokeWidth="2.5" /><rect x="31" y="18" width="8" height="48" fill="#FFF6E5" /><path d="M35 18c-8-14-18-8-12-2M35 18c8-14 18-8 12-2" fill="none" stroke="#7B5C9B" strokeWidth="2.5" /></svg>}
        </div>
        <div className="flex-1 min-w-0">
          <div className="font-black text-[15px] leading-tight">Quà Bí Mật</div>
          <div className="font-bold text-[11.5px] opacity-70 leading-snug">
            {gift?.stage === 'done' ? <span style={{ color: '#7B5C9B', opacity: 1 }} className="font-black text-[13px]">{gift.text}</span>
              : gift?.stage === 'opening' ? 'Đang mở quà…' : 'Xem 1 quảng cáo để mở quà: Xu, Đèn Gợi Ý hoặc dùng thử đồ hiếm 3 màn'}
          </div>
          <div className="font-black text-[11px] mt-0.5" style={{ color: 'var(--peach)' }}>Hôm nay còn {left}/{GIFT_PER_DAY} lượt</div>
        </div>
        <button onClick={() => { if (gift?.stage === 'done') setGift(null); else openGift() }} disabled={(left <= 0 && gift?.stage !== 'done') || !adService.canShowRewarded() || adBusy || gift?.stage === 'opening'}
          className="pill-3d peach flex items-center gap-1 px-3 text-[12px] shrink-0" style={{ height: 40, opacity: left <= 0 && !gift ? 0.5 : 1 }}>
          {gift?.stage === 'done' ? 'OK' : <><Icon n="ad" size={16} />Mở quà</>}
        </button>
      </div>

      {KINDS.map((kind) => {
        const m = KIND_META[kind]
        return (
          <div key={kind} className="mb-5">
            <div className="flex items-center gap-2" style={{ color: 'var(--ink)' }}>
              <Icon n={m.icon} size={19} /><span className="font-black text-[16px]">{m.title}</span>
              {kind === 'fx' && <span className="rounded-full text-white font-black text-[9px] px-1.5 py-0.5" style={{ background: 'var(--peach)' }}>MỚI</span>}
            </div>
            <div className="inline-block rounded-full font-bold text-[11px] leading-snug px-2.5 py-1 mt-1 mb-2" style={{ background: 'var(--slot)', color: 'var(--muted)' }}>{m.sub}</div>
            <div className="grid grid-cols-3 gap-2.5">
              {DECOR.filter((d) => d.kind === kind).map((d) => {
                const has = isOwned(save, d.id), on = equippedOf(save, kind).id === d.id, previewing = sel === d.id
                const trialLeft = save.unlockedDecor.includes(d.id) ? 0 : save.trial[d.id] ?? 0
                const prog = save.adProg[d.id] ?? 0
                return (
                  <div key={d.id} className="relative flex flex-col items-center gap-1 rounded-2xl p-2" style={{ background: 'var(--slot)', outline: on ? '3px solid var(--avocado)' : previewing ? '3px dashed var(--peach)' : 'none' }}>
                    {on && <span className="absolute z-10 rounded-full text-white font-black text-[9.5px] px-2 py-0.5" style={{ top: -8, background: 'var(--avocado)', boxShadow: '0 2px 4px rgba(0,0,0,.2)' }}>Đang dùng</span>}
                    <button onClick={() => tap(d)} aria-label={d.name} className="round-btn grid place-items-center w-full relative" style={{ height: 70 }}>
                      <Art d={d} previewing={previewing && !has} />
                      {!has && <span className="absolute right-0 top-0 grid place-items-center rounded-full" style={{ width: 20, height: 20, background: 'rgba(70,60,55,.55)', color: '#fff' }}><Icon n="lock" size={12} /></span>}
                    </button>
                    <div className="font-black text-[11.5px] leading-tight text-center" style={{ minHeight: 28 }}>{d.name}</div>
                    {previewing && <div className="rounded-full font-black text-[9.5px] leading-tight text-center px-2 py-1" style={{ background: '#FFF1C7', color: '#8A6A1E' }}>{usableAt(d.kind, save.current)}</div>}
                    {trialLeft > 0 && <div className="rounded-full font-black text-[9.5px] text-white px-2 py-0.5" style={{ background: '#B68CDB' }}>Dùng thử: còn {trialLeft} màn</div>}
                    {!has && (
                      <div className="flex flex-col gap-1 w-full">
                        <button onClick={() => buy(d)} className="pill-3d flex items-center justify-center gap-1 text-[12px] w-full" style={{ height: 28, boxShadow: '0 3px 0 var(--btn-edge)', opacity: save.coins >= d.price ? 1 : 0.6 }}><CoinSvg size={13} />{d.price} Xu</button>
                        <button onClick={() => watch(d)} disabled={!adService.canShowRewarded() || adBusy} className="round-btn flex items-center justify-center gap-1 rounded-full font-black text-[10.5px] w-full text-white leading-tight"
                          style={{ minHeight: 28, background: 'var(--peach)', opacity: adService.canShowRewarded() ? 1 : 0.4 }}>
                          <Icon n="ad" size={13} />{d.adMode === 'trial' ? 'Thử 1 màn (Ads)' : `Xem ${prog}/${d.adNeed} Ads`}
                        </button>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        )
      })}
    </Modal>
  )
}
