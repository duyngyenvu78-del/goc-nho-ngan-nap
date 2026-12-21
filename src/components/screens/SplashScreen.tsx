import { useEffect } from 'react'

export function SplashScreen({ onDone }: { onDone: () => void }) {
  useEffect(() => { const t = setTimeout(onDone, 1200); return () => clearTimeout(t) }, [onDone])
  return (
    <div className="fixed inset-0 z-[100] grid place-items-center" style={{ background: 'var(--bg)' }}>
      <div className="flex flex-col items-center gap-5">
        <div style={{ perspective: 500 }}>
          <svg width="112" height="112" viewBox="0 0 112 112" style={{ overflow: 'visible', filter: 'drop-shadow(-4px 8px 8px var(--shadow))' }}>
            <rect x="16" y="46" width="80" height="54" rx="12" fill="#6BBF7A" stroke="#4F9A5E" strokeWidth="4" />
            <rect x="26" y="58" width="60" height="8" rx="4" fill="#fff" opacity=".35" />
            <g style={{ transformOrigin: '56px 46px', animation: 'lidOpen .7s .15s cubic-bezier(.3,1.4,.5,1) both' }}>
              <rect x="10" y="28" width="92" height="22" rx="9" fill="#FF9E7D" stroke="#E07A58" strokeWidth="4" />
            </g>
            <g style={{ animation: 'popIn .5s .6s both' }}>
              <path d="M56 36l4 9 9 1-7 6 2 9-8-5-8 5 2-9-7-6 9-1z" fill="#FFC93C" stroke="#E39A1B" strokeWidth="2" strokeLinejoin="round" transform="translate(0 -14)" />
            </g>
          </svg>
        </div>
        <h1 className="font-black text-[26px] tracking-wide text-center" style={{ animation: 'popIn .5s .45s both', color: 'var(--ink)' }}>Góc Nhỏ Ngăn Nắp</h1>
      </div>
    </div>
  )
}
