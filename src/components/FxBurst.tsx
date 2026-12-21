import type { ReactNode } from 'react'

type Shape = (c: string, s: number) => ReactNode
const star: Shape = (c, s) => <svg width={s} height={s} viewBox="0 0 24 24"><path d="M12 1.5l2.8 7.2 7.7.5-6 4.9 2 7.4L12 17.4 5.5 21.5l2-7.4-6-4.9 7.7-.5z" fill={c} stroke="#E39A1B" strokeWidth="1.2" strokeLinejoin="round" /></svg>
const heart: Shape = (c, s) => <svg width={s} height={s} viewBox="0 0 24 24"><path d="M12 21s-8-5-8-11a4.5 4.5 0 018-2.8A4.5 4.5 0 0120 10c0 6-8 11-8 11z" fill={c} stroke="#D6637F" strokeWidth="1.2" strokeLinejoin="round" /></svg>
const bubble: Shape = (c, s) => <svg width={s} height={s} viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill={c} fillOpacity=".35" stroke="#7FB6D6" strokeWidth="1.4" /><path d="M7 9a6 6 0 013-3" stroke="#fff" strokeWidth="2" strokeLinecap="round" fill="none" /></svg>
const petal: Shape = (c, s) => <svg width={s} height={s} viewBox="0 0 24 24"><path d="M12 2c6 3 8 10 0 20C4 12 6 5 12 2z" fill={c} stroke="#E58AA8" strokeWidth="1" /><path d="M12 6v10" stroke="#fff" strokeOpacity=".6" strokeWidth="1.2" /></svg>
const dot: Shape = (c, s) => <svg width={s} height={s} viewBox="0 0 24 24"><circle cx="12" cy="12" r="8" fill={c} /><circle cx="9" cy="9" r="2.4" fill="#fff" fillOpacity=".7" /></svg>
const gem: Shape = (c, s) => <svg width={s} height={s} viewBox="0 0 24 24"><path d="M12 1l6 11-6 11L6 12z" fill={c} stroke="#fff" strokeOpacity=".7" strokeWidth="1.2" /></svg>

const RB = ['#F26B6B', '#FF9E5E', '#FFD166', '#6BBF7A', '#5DB7DE', '#B68CDB']
interface Cfg { n: number; dur: number; anim: 'fxOut' | 'fxRise' | 'fxFall'; size: number; shape: Shape; colors: string[]; dist: number; dir: 'out' | 'up' | 'down' }
const CFG: Record<string, Cfg> = {
  star: { n: 9, dur: 0.75, anim: 'fxOut', size: 16, shape: star, colors: ['#FFD166', '#FFC93C', '#FFF1A8'], dist: 46, dir: 'out' },
  heart: { n: 8, dur: 0.95, anim: 'fxRise', size: 17, shape: heart, colors: ['#F59BC0', '#F26B6B', '#FFB3CF'], dist: 52, dir: 'up' },
  bubble: { n: 9, dur: 1.2, anim: 'fxRise', size: 20, shape: bubble, colors: ['#BFE6FA', '#FFD0E6', '#C9F2DD'], dist: 62, dir: 'up' },
  petal: { n: 11, dur: 1.3, anim: 'fxFall', size: 16, shape: petal, colors: ['#FFC4D6', '#FFD9E4', '#F7A8C4'], dist: 58, dir: 'down' },
  firework: { n: 16, dur: 0.85, anim: 'fxOut', size: 11, shape: dot, colors: RB, dist: 64, dir: 'out' },
  glitter: { n: 18, dur: 0.95, anim: 'fxOut', size: 11, shape: gem, colors: RB, dist: 54, dir: 'out' },
}
export const fxShape = (fxId: string, size = 30) => { const c = CFG[fxId] ?? CFG.star; return c.shape(c.colors[0], size) }

/** One particle burst centred on (x, y) of its positioned parent. `loop` replays forever (shop preview). */
export function FxBurst({ fx, x, y, loop, scale = 1 }: { fx: string; x: number; y: number; loop?: boolean; scale?: number }) {
  const c = CFG[fx] ?? CFG.star
  return (
    <div className="absolute pointer-events-none z-50" style={{ left: x, top: y, width: 0, height: 0 }}>
      {Array.from({ length: c.n }, (_, i) => {
        const a = (i / c.n) * Math.PI * 2 + (i % 3) * 0.2
        const d = c.dist * scale * (0.7 + ((i * 37) % 10) / 20)
        const dx = c.dir === 'out' ? Math.cos(a) * d : Math.sin(i * 2.1) * d * 0.6
        const dy = c.dir === 'out' ? Math.sin(a) * d : c.dir === 'up' ? -d * (0.7 + (i % 4) * 0.15) : d * (0.6 + (i % 4) * 0.2)
        const sz = c.size * scale * (0.75 + (i % 3) * 0.25)
        return (
          <span key={i} className="absolute" style={{
            left: -sz / 2, top: -sz / 2, ['--dx' as string]: `${dx}px`, ['--dy' as string]: `${dy}px`, ['--r' as string]: `${(i % 2 ? 1 : -1) * (90 + i * 25)}deg`,
            animation: `${c.anim} ${c.dur}s ${(i % 4) * 0.04}s ease-out ${loop ? 'infinite' : 'both'}`, opacity: 0,
          }}>{c.shape(c.colors[i % c.colors.length], sz)}</span>
        )
      })}
    </div>
  )
}
