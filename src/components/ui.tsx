import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useSave } from '../store'
import { Icon } from './Icons'
import { sound } from '../audio/soundEngine'

export function RoundBtn({ icon, onClick, size = 46, badge, dim, className = '', children, label }: {
  icon?: string; onClick?: () => void; size?: number; badge?: boolean; dim?: boolean; className?: string; children?: ReactNode; label?: string
}) {
  return (
    <button aria-label={label ?? icon} disabled={dim} onClick={() => { sound.ui('pop_up'); onClick?.() }}
      className={`glass round-btn relative grid place-items-center rounded-full ${className}`}
      style={{ width: size, height: size, opacity: dim ? 0.45 : 1, color: 'var(--ink)' }}>
      {children ?? (icon && <Icon n={icon} size={size * 0.5} />)}
      {badge && <span className="absolute rounded-full" style={{ top: 2, right: 2, width: 13, height: 13, background: '#F26B6B', border: '2.5px solid var(--card)' }} />}
    </button>
  )
}

export function Modal({ children, onClose, wide, noClose }: { children: ReactNode; onClose?: () => void; wide?: boolean; noClose?: boolean }) {
  useEffect(() => { sound.duck(true); return () => sound.duck(false) }, [])
  return (
    <div className="fixed inset-0 z-[80] grid place-items-center anim-fade safe-top safe-bottom" style={{ background: 'rgba(40,28,20,.42)', backdropFilter: 'blur(3px)' }}
      onPointerDown={(e) => { if (e.target === e.currentTarget && !noClose) onClose?.() }}>
      <div className="card-soft anim-pop relative" style={{ width: wide ? 'min(94vw, 420px)' : 'min(88vw, 360px)', maxHeight: '86vh', overflow: 'auto', padding: 20 }}>
        {!noClose && onClose && (
          <button aria-label="close" onClick={() => { sound.ui('pop_up'); onClose() }} className="round-btn absolute grid place-items-center rounded-full"
            style={{ top: 10, right: 10, width: 34, height: 34, background: 'var(--slot)', color: 'var(--ink)' }}><Icon n="close" size={18} /></button>
        )}
        {children}
      </div>
    </div>
  )
}

export function Toggle({ on, onChange, icon, label }: { on: boolean; onChange: (v: boolean) => void; icon: string; label: string }) {
  return (
    <button onClick={() => { sound.ui('click_rotate'); onChange(!on) }} className="flex items-center w-full gap-3 py-2.5 text-left">
      <span className="grid place-items-center rounded-2xl" style={{ width: 38, height: 38, background: 'var(--slot)' }}><Icon n={icon} size={20} /></span>
      <span className="flex-1 font-extrabold text-[15px]">{label}</span>
      <span className="relative rounded-full transition-colors" style={{ width: 52, height: 30, background: on ? 'var(--avocado)' : 'var(--slot)', boxShadow: 'inset 0 2px 4px rgba(0,0,0,.15)' }}>
        <span className="absolute rounded-full bg-white transition-all" style={{ top: 3, left: on ? 25 : 3, width: 24, height: 24, boxShadow: '-1px 2px 4px rgba(0,0,0,.25)' }} />
      </span>
    </button>
  )
}

/** Subtle "in progress" badge for levels that have a saved draft. */
export function ResumeBadge({ className = '', style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full font-black text-white text-[10px] leading-none px-2 py-1 ${className}`}
      style={{ background: 'var(--peach)', boxShadow: '0 2px 4px rgba(0,0,0,.2)', ...style }}>
      <span className="rounded-full" style={{ width: 6, height: 6, background: '#fff', animation: 'glow 1.2s ease-in-out infinite' }} />Đang dở
    </span>
  )
}

export function VolumeSlider({ value, onChange, color }: { value: number; onChange: (v: number) => void; color?: string }) {
  return (
    <input type="range" min={0} max={100} step={1} value={Math.round(value * 100)} className="vol-range" aria-label="volume"
      style={{ ['--p' as string]: `${value * 100}%`, ...(color ? { ['--c' as string]: color } : {}) }}
      onChange={(e) => onChange(Number(e.target.value) / 100)} />
  )
}

type VolKey = 'masterVolume' | 'bgmVolume' | 'sfxVolume'
/** Sets a volume slider value: applies to the engine instantly (so the blip is audible) and persists it. */
export function useVolumeSetter() {
  const { update } = useSave()
  return (k: VolKey, v: number) => {
    sound.unlock()
    sound.setVolumes({ master: k === 'masterVolume' ? v : undefined, bgm: k === 'bgmVolume' ? v : undefined, sfx: k === 'sfxVolume' ? v : undefined })
    sound.preview(v)
    update((s) => ({ ...s, settings: { ...s.settings, [k]: v } }))
  }
}

/** Speaker button that opens a floating master-volume popover. */
export function VolumeButton({ size = 46 }: { size?: number }) {
  const { save, update } = useSave()
  const setVol = useVolumeSetter()
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const prev = useRef(0.85)
  const { masterVolume: mv, bgm, sfx } = save.settings
  const muted = mv <= 0 || (!bgm && !sfx)
  if (mv > 0) prev.current = mv
  useEffect(() => {
    if (!open) return
    const h = (e: PointerEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('pointerdown', h); return () => document.removeEventListener('pointerdown', h)
  }, [open])
  const toggleMute = () => {
    if (muted) {
      const v = prev.current || 0.85
      sound.setVolumes({ master: v })
      update((s) => ({ ...s, settings: { ...s.settings, masterVolume: v, bgm: true, sfx: true } }))
      setTimeout(() => sound.preview(v), 60)
    } else {
      sound.setVolumes({ master: 0 })
      update((s) => ({ ...s, settings: { ...s.settings, masterVolume: 0 } }))
    }
  }
  const icon = muted ? 'mute' : mv < 0.4 ? 'soundLow' : 'sound'
  return (
    <div ref={box} className="relative">
      <RoundBtn icon={icon} size={size} label="volume" onClick={() => setOpen((o) => !o)} />
      {open && (
        <div className="glass absolute right-0 z-30 flex items-center gap-2 rounded-3xl px-3 touch-none-all" style={{ top: size + 8, width: 230, height: 56, animation: 'zoomIn .18s ease-out both', transformOrigin: 'top right' }}>
          <button aria-label="mute" onClick={toggleMute} className="grid place-items-center rounded-full shrink-0" style={{ width: 36, height: 36, background: 'var(--slot)', color: 'var(--ink)' }}>
            <Icon n={muted ? 'mute' : 'sound'} size={20} />
          </button>
          <div className="flex-1 min-w-0"><VolumeSlider value={muted && mv <= 0 ? 0 : mv} onChange={(v) => { if (!bgm && !sfx && v > 0) update((s) => ({ ...s, settings: { ...s.settings, bgm: true, sfx: true } })); setVol('masterVolume', v) }} /></div>
          <span className="font-black text-[13px] tabular-nums text-right" style={{ width: 38 }}>{Math.round(mv * 100)}%</span>
        </div>
      )}
    </div>
  )
}
