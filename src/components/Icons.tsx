import type { ReactNode } from 'react'

const base = { fill: 'none', stroke: 'currentColor', strokeWidth: 2.4, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }
const P: Record<string, ReactNode> = {
  home: <><path d="M4 11l8-7 8 7" /><path d="M6 10v9h12v-9" /><path d="M10 19v-5h4v5" /></>,
  undo: <><path d="M9 7L4 12l5 5" /><path d="M4 12h10a6 6 0 010 12" transform="translate(0 -6)" /></>,
  reset: <><path d="M20 12a8 8 0 11-3-6.2" /><path d="M20 3v5h-5" /></>,
  bulb: <><path d="M9 18h6M10 21h4" /><path d="M12 3a6 6 0 00-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0012 3z" /></>,
  sound: <><path d="M4 9v6h4l5 4V5L8 9z" /><path d="M16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12" /></>,
  soundLow: <><path d="M4 9v6h4l5 4V5L8 9z" /><path d="M16.5 8.5a5 5 0 010 7" /></>,
  mute: <><path d="M4 9v6h4l5 4V5L8 9z" /><path d="M17 9l5 6M22 9l-5 6" /></>,
  gear: <><circle cx="12" cy="12" r="3.2" /><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1" /></>,
  album: <><rect x="4" y="5" width="16" height="15" rx="2" /><rect x="7" y="8" width="10" height="8" rx="1" /><path d="M7 18.5h6" /></>,
  note: <><path d="M5 4h14v11l-5 5H5z" /><path d="M14 20v-5h5" /><path d="M8 9h8M8 13h4" /></>,
  shop: <><path d="M4 9l1.5-5h13L20 9" /><path d="M4 9a2.7 2.7 0 005.3 0 2.7 2.7 0 005.4 0A2.7 2.7 0 0020 9" /><path d="M5.5 12v8h13v-8" /></>,
  parcel: <><path d="M3.5 8L12 4l8.5 4v9L12 21l-8.5-4z" /><path d="M3.5 8L12 12l8.5-4M12 12v9" /><path d="M7.7 6l8.6 4" /></>,
  close: <><path d="M6 6l12 12M18 6L6 18" /></>,
  play: <><path d="M8 5l11 7-11 7z" fill="currentColor" /></>,
  lock: <><rect x="5" y="11" width="14" height="9" rx="2.5" /><path d="M8 11V8a4 4 0 018 0v3" /></>,
  check: <><path d="M5 12.5l4.5 4.5L19 7.5" /></>,
  bolt: <><path d="M13 2L5 14h6l-1 8 8-12h-6z" fill="currentColor" /></>,
  ad: <><rect x="3" y="6" width="18" height="12" rx="3" /><path d="M10 10l4 2-4 2z" fill="currentColor" /></>,
  next: <><path d="M5 12h13M13 6l6 6-6 6" /></>,
  moon: <><path d="M20 14.5A8.5 8.5 0 119.5 4a7 7 0 0010.5 10.5z" /></>,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.2 5.2L7 7M17 17l1.8 1.8M18.8 5.2L17 7M7 17l-1.8 1.8" /></>,
  heart: <><path d="M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z" /></>,
  puzzle: <><path d="M9 4h3a2 2 0 114 0h3v5a2 2 0 100 4v5h-5a2 2 0 10-4 0H5v-5a2 2 0 100-4V4z" transform="scale(.95) translate(.6 .6)" /></>,
  skip: <><path d="M5 5l9 7-9 7z" fill="currentColor" /><path d="M18 5v14" /></>,
  sparkle: <><path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" fill="currentColor" /><path d="M19 3v4M17 5h4" /></>,
  gift: <><rect x="4" y="10" width="16" height="10" rx="2" /><rect x="3" y="7" width="18" height="4" rx="1.5" /><path d="M12 7v13" /><path d="M12 7C9 3 6 5 8 7M12 7c3-4 6-2 4 0" /></>,
  timer: <><circle cx="12" cy="13.5" r="7.5" /><path d="M12 9v5l3 2M9.5 2.5h5" /></>,
}
export function Icon({ n, size = 24, className, style }: { n: keyof typeof P | string; size?: number; className?: string; style?: React.CSSProperties }) {
  return <svg viewBox="0 0 24 24" width={size} height={size} {...base} className={className} style={style}>{P[n]}</svg>
}

export function StarSvg({ size = 22, filled = true, className, style }: { size?: number; filled?: boolean; className?: string; style?: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} className={className} style={style}>
      <path d="M12 2.2l2.9 6.2 6.8.8-5 4.6 1.3 6.7L12 17l-6 3.5 1.3-6.7-5-4.6 6.8-.8z" fill={filled ? '#FFC93C' : 'rgba(120,100,80,.25)'} stroke={filled ? '#E39A1B' : 'rgba(120,100,80,.35)'} strokeWidth="1.6" strokeLinejoin="round" />
      {filled && <path d="M9.6 8.6l2.4-4" stroke="#fff" strokeOpacity=".7" strokeWidth="1.6" strokeLinecap="round" />}
    </svg>
  )
}
export function CoinSvg({ size = 20 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size}>
      <circle cx="12" cy="12" r="10" fill="#FFC93C" stroke="#E39A1B" strokeWidth="1.8" /><circle cx="12" cy="12" r="6.4" fill="none" stroke="#E39A1B" strokeWidth="1.6" />
      <path d="M12 8.5v7M10 10.2h3a1.2 1.2 0 010 2.3h-2a1.2 1.2 0 000 2.3h3" fill="none" stroke="#E39A1B" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  )
}

/** Jar that visually fills with stars. */
export function StarJar({ ratio, size = 46 }: { ratio: number; size?: number }) {
  const fill = Math.max(0, Math.min(1, ratio))
  const h = 36 * fill
  return (
    <svg viewBox="0 0 40 48" width={size} height={size * 1.2} style={{ overflow: 'visible' }}>
      <defs><clipPath id="jarClip"><path d="M9 12h22l3 6v22a5 5 0 01-5 5H11a5 5 0 01-5-5V18z" /></clipPath></defs>
      <path d="M9 12h22l3 6v22a5 5 0 01-5 5H11a5 5 0 01-5-5V18z" fill="rgba(255,255,255,.55)" />
      <g clipPath="url(#jarClip)"><rect x="4" y={45 - h} width="34" height={h + 2} fill="#FFC93C" opacity=".9" style={{ transition: 'all .8s' }} />
        {fill > 0 && Array.from({ length: Math.ceil(fill * 6) }, (_, i) => <circle key={i} cx={12 + (i * 9) % 20} cy={42 - ((i * 7) % Math.max(10, h - 4))} r="2.4" fill="#fff" opacity=".7" />)}
      </g>
      <path d="M9 12h22l3 6v22a5 5 0 01-5 5H11a5 5 0 01-5-5V18z" fill="none" stroke="#B58B3E" strokeWidth="2" strokeLinejoin="round" />
      <rect x="8" y="5" width="24" height="8" rx="3" fill="#C98F63" stroke="#8A5A3C" strokeWidth="2" />
    </svg>
  )
}
