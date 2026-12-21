import { useEffect, useState } from 'react'
import { adService } from '../services/adService'
import { sound } from '../audio/soundEngine'
import { Icon } from './Icons'

type Req = { kind: 'rewarded' | 'interstitial'; resolve: (ok: boolean) => void }

/** Mock ad presenter – replace with AdMob/Poki SDK callbacks. */
export function AdOverlay() {
  const [req, setReq] = useState<Req | null>(null)
  const [t, setT] = useState(0)
  useEffect(() => { adService.setPresenter((kind) => new Promise<boolean>((resolve) => { setT(kind === 'rewarded' ? 3 : 2); setReq({ kind, resolve }) })) }, [])
  useEffect(() => { if (req) { sound.duck(true); return () => sound.duck(false) } }, [req])
  useEffect(() => {
    if (!req || t <= 0) return
    const id = setTimeout(() => setT((x) => x - 1), 1000); return () => clearTimeout(id)
  }, [req, t])
  if (!req) return null
  const close = (ok: boolean) => { req.resolve(ok); setReq(null) }
  const ready = t <= 0
  return (
    <div className="fixed inset-0 z-[200] grid place-items-center anim-fade" style={{ background: 'linear-gradient(160deg,#2B3350,#1B1F30)' }}>
      <div className="flex flex-col items-center gap-5 text-white">
        <div className="grid place-items-center rounded-[28px]" style={{ width: 150, height: 150, background: 'rgba(255,255,255,.1)', border: '2px dashed rgba(255,255,255,.35)' }}>
          <Icon n="ad" size={64} />
        </div>
        <div className="font-black tracking-widest opacity-80 text-sm">AD</div>
        <div className="grid place-items-center rounded-full font-black text-xl" style={{ width: 54, height: 54, border: '3px solid rgba(255,255,255,.4)', background: ready ? 'var(--avocado)' : 'transparent' }}>
          {ready ? <button onClick={() => close(true)} aria-label="close" className="grid place-items-center w-full h-full"><Icon n="check" size={28} /></button> : t}
        </div>
      </div>
      {!ready && req.kind === 'rewarded' && <button onClick={() => close(false)} className="absolute top-4 right-4 text-white/60" style={{ top: 'max(env(safe-area-inset-top),16px)' }}><Icon n="close" size={26} /></button>}
    </div>
  )
}
