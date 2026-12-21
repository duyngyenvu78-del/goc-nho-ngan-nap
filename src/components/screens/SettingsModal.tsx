import { useState } from 'react'
import { Modal, Toggle, VolumeSlider, useVolumeSetter } from '../ui'
import { Icon } from '../Icons'
import { useSave } from '../../store'
import { sound } from '../../audio/soundEngine'

export function SettingsModal({ onClose }: { onClose: () => void }) {
  const { save, update, reset } = useSave()
  const [step, setStep] = useState(0)
  const setVol = useVolumeSetter()
  const set = (k: 'bgm' | 'sfx' | 'haptics' | 'dark' | 'relaxedMode') => (v: boolean) => update((s) => ({ ...s, settings: { ...s.settings, [k]: v } }))
  return (
    <Modal onClose={onClose}>
      <h2 className="font-black text-xl mb-1 pr-8">Cài đặt</h2>
      <div className="divide-y" style={{ borderColor: 'var(--slot)' }}>
        <Toggle on={save.settings.bgm} onChange={set('bgm')} icon="sound" label="Nhạc nền (BGM)" />
        <div className="py-2 pl-[50px] pr-1 flex items-center gap-3 touch-none-all"><VolumeSlider value={save.settings.bgmVolume} onChange={(v) => setVol('bgmVolume', v)} /><span className="font-black text-[13px] tabular-nums w-10 text-right">{Math.round(save.settings.bgmVolume * 100)}%</span></div>
        <Toggle on={save.settings.sfx} onChange={set('sfx')} icon="bolt" label="Hiệu ứng (SFX)" />
        <div className="py-2 pl-[50px] pr-1 flex items-center gap-3 touch-none-all"><VolumeSlider value={save.settings.sfxVolume} onChange={(v) => setVol('sfxVolume', v)} color="var(--peach)" /><span className="font-black text-[13px] tabular-nums w-10 text-right">{Math.round(save.settings.sfxVolume * 100)}%</span></div>
        <Toggle on={save.settings.haptics} onChange={(v) => { set('haptics')(v); sound.hapticsOn = v; if (v) sound.vibrate(20) }} icon="heart" label="Rung (Haptics)" />
        <Toggle on={save.settings.dark} onChange={set('dark')} icon={save.settings.dark ? 'moon' : 'sun'} label="Sáng / Tối" />
        <Toggle on={save.settings.relaxedMode} onChange={set('relaxedMode')} icon="timer" label="Chế độ Thư Giãn (Không giới hạn giờ)" />
        <Toggle on={save.removeAds} onChange={(v) => update((s) => ({ ...s, removeAds: v }))} icon="ad" label="Xóa quảng cáo" />
      </div>
      <button onClick={() => { sound.ui('pop_up'); if (step === 0) { setStep(1); setTimeout(() => setStep(0), 3500) } else { reset(); setStep(0); onClose() } }}
        className="pill-3d peach w-full mt-4 flex items-center justify-center gap-2 text-[15px]" style={{ height: 50, background: step ? '#E5534B' : undefined, boxShadow: step ? '0 6px 0 #B03A33' : undefined }}>
        <Icon n="reset" size={20} />{step ? 'Chắc chắn xóa? Nhấn lần nữa' : 'Đặt lại tiến độ'}
      </button>
    </Modal>
  )
}
