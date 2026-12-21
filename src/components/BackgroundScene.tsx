import { useMemo } from 'react'
import type { Surface } from '../types/game'

interface Props { chapter: 1 | 2 | 3; surface?: Surface; desk?: string }

const dust = Array.from({ length: 16 }, (_, i) => ({ l: (i * 61) % 100, t: 20 + ((i * 37) % 70), d: 6 + (i % 5) * 2, s: 2 + (i % 3) * 1.5, delay: (i * 0.9) % 8 }))
const sparks = Array.from({ length: 14 }, (_, i) => ({ l: (i * 73) % 96 + 2, t: (i * 41) % 90 + 4, d: 2.4 + (i % 4) * 0.7, delay: (i * 0.5) % 5 }))
const bokeh = Array.from({ length: 12 }, (_, i) => ({ l: (i * 83) % 100, t: 30 + ((i * 29) % 70), s: 24 + (i % 4) * 16, d: 7 + (i % 5) * 2, delay: (i * 1.3) % 9 }))

function deskTexture(desk: string): React.CSSProperties {
  if (desk === 'desk_terrazzo') return {
    backgroundColor: '#EDE3D6',
    backgroundImage: 'radial-gradient(circle at 12% 18%, #D98F7A 0 5px, transparent 6px), radial-gradient(circle at 70% 30%, #7FA79B 0 6px, transparent 7px), radial-gradient(circle at 40% 70%, #E3C07A 0 5px, transparent 6px), radial-gradient(circle at 88% 82%, #9A8FB8 0 6px, transparent 7px), radial-gradient(circle at 25% 90%, #6F6A66 0 3px, transparent 4px), radial-gradient(circle at 58% 12%, #6F6A66 0 3px, transparent 4px)',
    backgroundSize: '120px 120px',
  }
  if (desk === 'desk_walnut') return {
    backgroundColor: '#6B4630',
    backgroundImage: 'repeating-linear-gradient(90deg, rgba(30,16,8,.28) 0 2px, transparent 2px 74px), repeating-linear-gradient(0deg, rgba(255,220,180,.06) 0 2px, transparent 2px 9px), linear-gradient(180deg, #7A5238, #5A3824)',
  }
  if (desk === 'desk_picnic') return {
    backgroundColor: '#BFE3B4',
    backgroundImage: 'repeating-linear-gradient(90deg, rgba(255,255,255,.55) 0 28px, transparent 28px 56px), repeating-linear-gradient(0deg, rgba(255,255,255,.45) 0 28px, transparent 28px 56px), radial-gradient(circle at 30% 30%, #CFEFC4, #A9D79C)',
  }
  if (desk === 'desk_marble') return {
    backgroundColor: '#D8F1E8',
    backgroundImage: 'linear-gradient(115deg, transparent 38%, rgba(120,190,170,.35) 39%, transparent 41%), linear-gradient(65deg, transparent 58%, rgba(120,190,170,.3) 59%, transparent 61.5%), linear-gradient(160deg, transparent 20%, rgba(255,255,255,.55) 21%, transparent 24%), linear-gradient(180deg, #E4F7F0, #CBE9DE)',
    backgroundSize: '220px 220px, 260px 260px, 300px 300px, 100% 100%',
  }
  if (desk === 'desk_checker') return {
    backgroundColor: '#FFF3F0',
    backgroundImage: 'linear-gradient(45deg, #F7B0A0 25%, transparent 25%, transparent 75%, #F7B0A0 75%), linear-gradient(45deg, #F7B0A0 25%, transparent 25%, transparent 75%, #F7B0A0 75%)',
    backgroundSize: '56px 56px', backgroundPosition: '0 0, 28px 28px',
  }
  return {
    backgroundColor: '#D9A66C',
    backgroundImage: 'repeating-linear-gradient(90deg, rgba(120,76,40,.16) 0 2px, transparent 2px 86px), repeating-linear-gradient(0deg, rgba(255,255,255,.05) 0 3px, transparent 3px 11px), linear-gradient(180deg, #E1B27C, #CC9660)',
  }
}

export function BackgroundScene({ chapter, surface, desk = 'desk_oak' }: Props) {
  const base = useMemo<React.CSSProperties>(() => {
    if (chapter === 1) return deskTexture(desk)
    if (chapter === 2) return {
      backgroundColor: '#DDF1E6',
      backgroundImage: 'linear-gradient(rgba(255,255,255,.7) 2px, transparent 2px), linear-gradient(90deg, rgba(255,255,255,.7) 2px, transparent 2px), linear-gradient(180deg, #E6F6EC, #FFF8EA)',
      backgroundSize: '64px 64px, 64px 64px, 100% 100%',
    }
    if (surface === 'grass') return {
      backgroundColor: '#B8DE9A',
      backgroundImage: 'repeating-conic-gradient(from 0deg at 50% 50%, rgba(255,255,255,.12) 0 8deg, transparent 8deg 22deg), radial-gradient(circle at 20% 20%, #CBE9AE, #A5D486 70%), repeating-linear-gradient(45deg, #fff6 0 18px, #ffffff00 18px 36px)',
      backgroundBlendMode: 'overlay, normal, soft-light',
    }
    return {
      backgroundColor: '#B98A5C',
      backgroundImage: 'repeating-linear-gradient(90deg, rgba(70,40,20,.22) 0 2px, transparent 2px 70px), repeating-linear-gradient(0deg, rgba(255,255,255,.06) 0 2px, transparent 2px 9px), linear-gradient(180deg, #C69668, #A97B50)',
    }
  }, [chapter, surface, desk])

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none" style={{ ...base, transition: 'background .4s' }}>
      {chapter === 2 && (
        <div className="absolute" style={{ left: '-10%', right: '-10%', bottom: 0, height: '78%', background: 'linear-gradient(180deg, rgba(255,255,255,.88), rgba(244,248,246,.95))', backgroundImage: 'linear-gradient(115deg, transparent 40%, rgba(160,170,180,.18) 41%, transparent 43%), linear-gradient(60deg, transparent 62%, rgba(160,170,180,.15) 63%, transparent 64.5%), linear-gradient(180deg, rgba(255,255,255,.88), rgba(244,248,246,.95))', borderRadius: '40px 40px 0 0', boxShadow: '0 -8px 24px rgba(92,68,52,.12)' }} />
      )}
      {chapter === 1 && (
        <>
          <div className="absolute" style={{ top: '-20%', left: '-30%', width: '90%', height: '160%', transform: 'rotate(-28deg)', transformOrigin: 'top left', background: 'linear-gradient(90deg, rgba(255,236,170,0) 0%, rgba(255,236,170,.34) 30%, rgba(255,236,170,0) 52%, rgba(255,236,170,.2) 70%, rgba(255,236,170,0) 100%)', animation: 'rays 7s ease-in-out infinite' }} />
          {dust.map((d, i) => <span key={i} className="absolute rounded-full" style={{ left: `${d.l}%`, top: `${d.t}%`, width: d.s, height: d.s, background: 'rgba(255,248,220,.9)', animation: `dust ${d.d}s ${d.delay}s linear infinite`, opacity: 0 }} />)}
        </>
      )}
      {chapter === 2 && sparks.map((s, i) => (
        <svg key={i} className="absolute" width="14" height="14" viewBox="0 0 24 24" style={{ left: `${s.l}%`, top: `${s.t}%`, animation: `sparkle ${s.d}s ${s.delay}s ease-in-out infinite`, opacity: 0 }}>
          <path d="M12 1l2.6 8.4L23 12l-8.4 2.6L12 23l-2.6-8.4L1 12l8.4-2.6z" fill="#FFE9A8" />
        </svg>
      ))}
      {chapter === 3 && bokeh.map((b, i) => (
        <span key={i} className="absolute rounded-full" style={{ left: `${b.l}%`, top: `${b.t}%`, width: b.s, height: b.s, background: 'radial-gradient(circle, rgba(255,246,200,.8), rgba(255,246,200,.05) 70%)', animation: `bokeh ${b.d}s ${b.delay}s ease-in-out infinite`, opacity: 0 }} />
      ))}
      <div className="absolute inset-0 transition-opacity duration-500" style={{ background: 'radial-gradient(ellipse at 50% 40%, transparent 40%, rgba(60,40,24,.22) 100%)' }} />
      <div className="absolute inset-0 bg-night" />
    </div>
  )
}
