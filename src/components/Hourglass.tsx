import { useId } from 'react'

interface Props {
  /** remaining fraction 0..1 */
  ratio: number
  /** increments every time the glass should flip 180° */
  flips: number
  size?: number
  running?: boolean
  warn?: boolean
}

const TOP = 'M8 6H32C32 18 22 24 20 28C18 24 8 18 8 6Z'
const BOT = 'M20 28C22 32 32 38 32 50H8C8 38 18 32 20 28Z'

/** Inline-SVG hourglass: sand level follows `ratio`; rotates 180° per `flips`. */
export function Hourglass({ ratio, flips, size = 26, running = true, warn }: Props) {
  const id = useId().replace(/:/g, '')
  const r = Math.max(0, Math.min(1, ratio))
  const h = 22 * r, hb = 22 * (1 - r)
  // after an odd number of flips the DOM-bottom bulb is visually on top and holds the remaining sand
  const odd = flips % 2 === 1
  const sandTop = odd ? hb : h
  const sandBot = odd ? h : hb
  const sand = warn ? '#F2A83B' : '#E8B85A'
  return (
    <svg width={size} height={size * 1.4} viewBox="0 0 40 56" className="hg-rot" style={{ transform: `rotate(${flips * 180}deg)`, overflow: 'visible' }} aria-hidden>
      <defs>
        <clipPath id={`${id}t`}><path d={TOP} /></clipPath>
        <clipPath id={`${id}b`}><path d={BOT} /></clipPath>
      </defs>
      <rect x="4" y="1" width="32" height="5" rx="2.5" fill="#B98A5E" />
      <rect x="4" y="50" width="32" height="5" rx="2.5" fill="#B98A5E" />
      <path d={TOP} fill="rgba(255,255,255,.35)" /><path d={BOT} fill="rgba(255,255,255,.35)" />
      <g clipPath={`url(#${id}t)`}><rect x="6" y={28 - sandTop} width="28" height={sandTop} fill={sand} style={{ transition: 'all .9s linear' }} /></g>
      <g clipPath={`url(#${id}b)`}><rect x="6" y={50 - sandBot} width="28" height={sandBot + 0.5} fill={sand} style={{ transition: 'all .9s linear' }} /></g>
      {running && r > 0 && r < 1 && <line x1="20" y1="27" x2="20" y2={50 - sandBot} stroke={sand} strokeWidth="1.6" strokeDasharray="2 4" style={{ animation: 'hgStream .4s linear infinite' }} />}
      <path d={TOP} fill="none" stroke="var(--ink)" strokeWidth="2" strokeLinejoin="round" />
      <path d={BOT} fill="none" stroke="var(--ink)" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  )
}
