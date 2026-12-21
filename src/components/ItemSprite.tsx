import type { ReactNode } from 'react'
import { shade } from '../rng'

type Draw = (c: string, o: string, l: string) => ReactNode
const S = { strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const, strokeWidth: 2.5 }

const GRAY = '#C9CFD6', GRAYD = '#8E98A4', WOOD = '#D9A66C', CREAM = '#FFF6E5', DARK = '#4A3B32'

const D: Record<string, [number, number, Draw]> = {
  pen: [24, 100, (c, o, l) => (<g {...S} stroke={o}>
    <rect x="5" y="14" width="14" height="62" rx="7" fill={c} />
    <path d="M5 76h14l-7 20z" fill="#F3D9B1" /><path d="M10.5 90l1.5 6 1.5-6z" fill={DARK} />
    <rect x="5" y="6" width="14" height="16" rx="6" fill={l} /><path d="M17 24v22" stroke="#fff" strokeOpacity=".6" /></g>)],
  pencil: [22, 100, (c, o) => (<g {...S} stroke={o}>
    <rect x="4" y="16" width="14" height="58" fill={c} /><path d="M4 74h14l-7 22z" fill="#F2C99A" /><path d="M8.5 87l2.5 9 2.5-9z" fill={DARK} />
    <rect x="4" y="8" width="14" height="10" rx="3" fill="#F5A3B5" /><rect x="4" y="16" width="14" height="4" fill="#C9CFD6" />
    <path d="M9 22v48M13 22v48" stroke={shade(c, -0.25)} strokeOpacity=".5" /></g>)],
  marker: [28, 100, (c, o) => (<g {...S} stroke={o}>
    <rect x="5" y="30" width="18" height="62" rx="7" fill="#fff" /><rect x="5" y="52" width="18" height="22" fill={c} />
    <rect x="8" y="8" width="12" height="24" rx="3" fill={c} /><rect x="10" y="2" width="8" height="8" rx="2" fill={shade(c, -0.3)} /></g>)],
  crayon: [24, 100, (c, o, l) => (<g {...S} stroke={o}>
    <path d="M5 30h14v62H5z" fill={c} /><path d="M5 30c0-14 4-22 7-26 3 4 7 12 7 26z" fill={c} />
    <rect x="5" y="46" width="14" height="30" fill="#FFF6E5" /><path d="M5 56h14M5 66h14" stroke={c} /><path d="M8 34v8" stroke={l} strokeWidth="3" /></g>)],
  eraser: [70, 44, (c, o) => (<g {...S} stroke={o}>
    <rect x="4" y="6" width="62" height="32" rx="9" fill="#F5A3B5" /><rect x="22" y="6" width="26" height="32" fill={c} /><path d="M12 14v6" stroke="#fff" strokeOpacity=".6" /></g>)],
  scissors: [60, 100, (c, o) => (<g {...S} stroke={o}>
    <path d="M24 56L40 6l5 3-10 50z" fill={GRAY} /><path d="M36 56L20 6l-5 3 10 50z" fill="#DDE2E8" />
    <circle cx="19" cy="76" r="13" fill="none" stroke={c} strokeWidth="7" /><circle cx="41" cy="76" r="13" fill="none" stroke={c} strokeWidth="7" />
    <circle cx="30" cy="54" r="3" fill={GRAYD} /></g>)],
  ruler: [26, 100, () => (<g {...S} stroke="#B58B3E">
    <rect x="4" y="4" width="18" height="92" rx="3" fill="#F4D58D" />{Array.from({ length: 10 }, (_, i) => <path key={i} d={`M4 ${12 + i * 8.5}h${i % 2 ? 6 : 10}`} />)}</g>)],
  notebook: [70, 90, (c, o, l) => (<g {...S} stroke={o}>
    <rect x="8" y="4" width="56" height="82" rx="7" fill={c} /><rect x="8" y="4" width="10" height="82" rx="4" fill={shade(c, -0.18)} />
    <rect x="28" y="20" width="26" height="22" rx="4" fill={l} /><path d="M30 56h22M30 64h16" stroke="#fff" strokeOpacity=".7" /></g>)],
  book: [70, 90, (c, o, l) => (<g {...S} stroke={o}>
    <rect x="6" y="6" width="58" height="80" rx="6" fill={c} /><rect x="12" y="6" width="52" height="80" rx="5" fill={shade(c, 0.1)} />
    <rect x="58" y="10" width="8" height="72" rx="2" fill="#FFF6E5" /><rect x="22" y="22" width="30" height="8" rx="3" fill={l} /><path d="M22 40h24" stroke={l} /></g>)],
  cup: [74, 70, (c, o, l) => (<g {...S} stroke={o}>
    <path d="M56 24h8a8 8 0 010 22h-9" fill="none" strokeWidth="6" stroke={c} /><path d="M10 14h46v32a14 14 0 01-14 14H24a14 14 0 01-14-14z" fill={c} />
    <ellipse cx="33" cy="14" rx="23" ry="6" fill={shade(c, -0.25)} /><path d="M18 26v14" stroke={l} strokeWidth="4" /></g>)],
  clip: [34, 80, () => (<g fill="none" stroke={GRAYD} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round"><path d="M10 52V18a8 8 0 0116 0v50a12 12 0 01-24 0V30" transform="translate(4 2)" /></g>)],
  lamp: [70, 90, (c, o) => (<g {...S} stroke={o}>
    <ellipse cx="34" cy="80" rx="22" ry="7" fill={shade(c, -0.15)} /><path d="M34 76L24 44l22-14" fill="none" strokeWidth="5" stroke={GRAYD} />
    <path d="M14 30l22-18 20 22z" fill={c} /><circle cx="24" cy="44" r="4" fill={GRAY} /></g>)],
  jar: [56, 80, (c, o, l) => (<g {...S} stroke={o}>
    <rect x="9" y="6" width="38" height="14" rx="5" fill="#8B6B4A" /><path d="M10 20h36l4 10v38a10 10 0 01-10 10H16a10 10 0 01-10-10V30z" fill="#EAF5F2" fillOpacity=".85" />
    <path d="M8 44h40v24a8 8 0 01-8 8H16a8 8 0 01-8-8z" fill={c} stroke="none" /><rect x="16" y="46" width="24" height="16" rx="4" fill="#FFF6E5" /><path d="M14 30v10" stroke="#fff" strokeWidth="3" /></g>)],
  bottle: [40, 100, (c, o, l) => (<g {...S} stroke={o}>
    <rect x="14" y="4" width="12" height="12" rx="3" fill={shade(c, -0.25)} /><path d="M15 16h10l6 14v56a9 9 0 01-9 9H18a9 9 0 01-9-9V30z" fill={c} />
    <rect x="11" y="48" width="18" height="26" rx="3" fill="#FFF6E5" /><path d="M14 34v8" stroke={l} strokeWidth="3" /></g>)],
  milk: [50, 90, (c, o) => (<g {...S} stroke={o}>
    <path d="M8 26l17-18 17 18z" fill={c} /><rect x="8" y="26" width="34" height="58" rx="4" fill="#fff" /><rect x="8" y="46" width="34" height="18" fill={c} /><circle cx="25" cy="55" r="5" fill="#fff" /></g>)],
  yogurt: [52, 62, (c, o) => (<g {...S} stroke={o}>
    <path d="M6 14h40l-4 42a4 4 0 01-4 4H14a4 4 0 01-4-4z" fill="#fff" /><path d="M8 28h36l-1.5 16h-33z" fill={c} /><rect x="4" y="8" width="44" height="8" rx="4" fill={shade(c, -0.1)} /></g>)],
  butter: [80, 52, (c, o) => (<g {...S} stroke={o}>
    <path d="M6 22l14-14h56l-14 14z" fill={shade(c, 0.3)} /><rect x="6" y="22" width="56" height="26" rx="3" fill={c} /><path d="M62 22l14-14v26l-14 14z" fill={shade(c, -0.1)} /></g>)],
  apple: [64, 64, (c, o, l) => (<g {...S} stroke={o}>
    <path d="M32 18c-8-8-24-2-24 16 0 14 10 26 18 26 3 0 4-1 6-1s3 1 6 1c8 0 18-12 18-26 0-18-16-24-24-16z" fill={c} /><path d="M32 18c0-6 2-10 6-12" fill="none" /><path d="M36 10c6-6 14-2 12 2-4 4-10 4-12-2z" fill="#6BBF7A" /><path d="M16 30c1-6 4-9 8-10" fill="none" stroke={l} strokeWidth="3.5" /></g>)],
  carrot: [40, 92, (c, o) => (<g {...S} stroke={o}>
    <path d="M12 22h16l-4 66a2 2 0 01-8 0z" fill={c} /><path d="M20 22c-4-8-8-12-10-14M20 22c0-8 0-12 0-16M20 22c4-8 8-12 11-13" stroke="#4FA65E" strokeWidth="5" fill="none" /><path d="M14 38h7M16 54h6M17 70h4" stroke={shade(c, -0.3)} /></g>)],
  egg: [48, 62, (c, o, l) => (<g {...S} stroke={o}>
    <path d="M24 4c12 0 20 22 20 36a20 20 0 01-40 0C4 26 12 4 24 4z" fill={c} /><path d="M14 30c1-8 4-14 8-17" fill="none" stroke={l} strokeWidth="4" /></g>)],
  cookie: [64, 64, (c, o) => (<g {...S} stroke={o}>
    <circle cx="32" cy="32" r="26" fill={c} /><g fill={shade(c, -0.5)} stroke="none"><circle cx="22" cy="24" r="4" /><circle cx="40" cy="22" r="3.5" /><circle cx="32" cy="38" r="4.5" /><circle cx="19" cy="42" r="3" /><circle cx="45" cy="40" r="3.5" /></g></g>)],
  tomato: [64, 60, (c, o, l) => (<g {...S} stroke={o}>
    <ellipse cx="32" cy="36" rx="26" ry="22" fill={c} /><path d="M32 14l-8 7 8-2 8 2z" fill="#4FA65E" /><path d="M32 12l-3 7h6z" fill="#4FA65E" /><path d="M16 32c1-5 4-8 8-9" fill="none" stroke={l} strokeWidth="3.5" /></g>)],
  bread: [76, 56, (c, o, l) => (<g {...S} stroke={o}>
    <path d="M10 26c0-14 12-18 28-18s28 4 28 18c0 4-2 6-4 7v16a6 6 0 01-6 6H20a6 6 0 01-6-6V33c-2-1-4-3-4-7z" fill={c} /><path d="M26 20l6 8M38 18l6 8M50 20l5 7" fill="none" stroke={l} strokeWidth="3.5" /></g>)],
  cheese: [76, 56, (c, o) => (<g {...S} stroke={o}>
    <path d="M6 44L66 10v34a4 4 0 01-4 4H10a4 4 0 01-4-4z" fill={c} /><g fill={shade(c, -0.18)} stroke="none"><circle cx="46" cy="34" r="4" /><circle cx="28" cy="40" r="3.5" /><circle cx="56" cy="22" r="3" /></g></g>)],
  broccoli: [64, 72, (c, o) => (<g {...S} stroke={o}>
    <path d="M26 40h12l3 26a3 3 0 01-3 3H26a3 3 0 01-3-3z" fill="#B7D88E" /><circle cx="20" cy="30" r="13" fill={c} /><circle cx="44" cy="30" r="13" fill={c} /><circle cx="32" cy="20" r="14" fill={c} /><circle cx="32" cy="34" r="11" fill={c} stroke="none" /></g>)],
  shirt: [90, 84, (c, o, l) => (<g {...S} stroke={o}>
    <path d="M30 8l-24 12 8 18 10-4v44h36V34l10 4 8-18L60 8c-3 8-8 11-15 11S33 16 30 8z" fill={c} /><path d="M36 10c3 6 6 8 9 8s6-2 9-8" fill="none" stroke={l} strokeWidth="3" /></g>)],
  sock: [56, 80, (c, o) => (<g {...S} stroke={o}>
    <path d="M14 6h22v38l14 14a12 12 0 01-4 18c-6 4-14 2-18-4L10 46z" fill="#fff" /><rect x="14" y="6" width="22" height="12" fill={c} /><path d="M10 52l10 10" stroke={c} strokeWidth="6" /></g>)],
  shoe: [90, 56, (c, o, l) => (<g {...S} stroke={o}>
    <path d="M6 14h22c3 10 10 14 20 16 14 3 36 4 36 20 0 3-2 4-4 4H10a4 4 0 01-4-4z" fill={c} /><path d="M6 46h78v6a3 3 0 01-3 3H9a3 3 0 01-3-3z" fill="#fff" /><path d="M32 22l6 4M42 26l6 4" stroke="#fff" strokeWidth="3" /></g>)],
  tube: [40, 100, (c, o, l) => (<g {...S} stroke={o}>
    <path d="M9 6h22l-2 8H11z" fill={shade(c, -0.25)} /><path d="M11 14h18l2 62H9z" fill={c} /><rect x="12" y="76" width="16" height="18" rx="4" fill="#fff" /><rect x="13" y="38" width="14" height="22" rx="3" fill="#FFF6E5" stroke="none" /><path d="M14 22v10" stroke={l} strokeWidth="3" /></g>)],
  camera: [80, 62, (c, o) => (<g {...S} stroke={o}>
    <rect x="6" y="16" width="68" height="42" rx="9" fill={c} /><path d="M24 16l4-8h18l4 8z" fill={shade(c, -0.2)} /><circle cx="40" cy="38" r="15" fill="#fff" /><circle cx="40" cy="38" r="9" fill="#4A5568" /><circle cx="62" cy="26" r="3" fill="#FFD166" stroke="none" /></g>)],
  lipstick: [30, 92, (c, o) => (<g {...S} stroke={o}>
    <path d="M9 40V14l12-8v34z" fill={c} /><rect x="6" y="40" width="18" height="46" rx="3" fill="#E6C27A" /><rect x="6" y="40" width="18" height="10" fill="#C9A24F" /></g>)],
  brush: [30, 96, (c, o) => (<g {...S} stroke={o}>
    <path d="M10 6c-4 14-2 24 5 28 7-4 9-14 5-28-4-3-7-3-10 0z" fill={c} /><rect x="9" y="32" width="12" height="10" fill={GRAY} /><path d="M10 42h10l-2 46a3 3 0 01-6 0z" fill={WOOD} /></g>)],
  compact: [66, 66, (c, o) => (<g {...S} stroke={o}>
    <circle cx="33" cy="33" r="27" fill={c} /><circle cx="33" cy="33" r="19" fill="#EAF5F2" /><path d="M24 26c3-5 8-7 12-6" fill="none" stroke="#fff" strokeWidth="3.5" /></g>)],
  perfume: [50, 84, (c, o, l) => (<g {...S} stroke={o}>
    <rect x="17" y="4" width="16" height="12" rx="3" fill="#E6C27A" /><rect x="22" y="16" width="6" height="8" fill={GRAY} /><rect x="6" y="24" width="38" height="56" rx="10" fill={c} fillOpacity=".92" /><rect x="14" y="42" width="22" height="16" rx="4" fill="#FFF6E5" /><path d="M12 32v12" stroke={l} strokeWidth="3" /></g>)],
  hammer: [76, 90, (c, o) => (<g {...S} stroke={o}>
    <rect x="30" y="24" width="14" height="64" rx="5" fill={WOOD} /><path d="M10 8h54a4 4 0 014 4v14a4 4 0 01-4 4H28L10 30z" fill={c} /><path d="M10 8v22" stroke={shade(c, -0.3)} strokeWidth="5" /></g>)],
  screwdriver: [30, 100, (c, o) => (<g {...S} stroke={o}>
    <rect x="6" y="4" width="18" height="44" rx="8" fill={c} /><path d="M8 18h14M8 26h14M8 34h14" stroke={shade(c, -0.25)} /><rect x="12" y="48" width="6" height="40" fill={GRAY} /><path d="M12 88l3 8 3-8z" fill={GRAYD} /></g>)],
  wrench: [50, 100, (c, o) => (<g {...S} stroke={o}>
    <path d="M14 4h22v22l-6 4 2 62a5 5 0 01-10 0l2-62-10-4z" fill={c} /><rect x="20" y="6" width="10" height="16" rx="2" fill="#FFF6E5" stroke="none" /></g>)],
  pill: [44, 80, (c, o) => (<g {...S} stroke={o}>
    <rect x="6" y="6" width="32" height="16" rx="5" fill="#fff" /><rect x="8" y="22" width="28" height="54" rx="8" fill="#F5A25D" fillOpacity=".92" /><rect x="11" y="38" width="22" height="22" rx="3" fill="#fff" stroke="none" /><path d="M22 42v14M15 49h14" stroke={c} strokeWidth="4" /></g>)],
  syrup: [46, 84, (c, o) => (<g {...S} stroke={o}>
    <rect x="14" y="4" width="18" height="12" rx="3" fill={c} /><path d="M14 16h18l6 12v46a8 8 0 01-8 8H16a8 8 0 01-8-8V28z" fill="#B5764A" fillOpacity=".92" /><rect x="11" y="42" width="24" height="24" rx="4" fill="#fff" stroke="none" /><circle cx="23" cy="54" r="6" fill={c} stroke="none" /></g>)],
  bandage: [84, 40, (c, o) => (<g {...S} stroke={o}>
    <rect x="4" y="8" width="76" height="24" rx="12" fill={c} /><rect x="30" y="8" width="24" height="24" fill="#FFF6E5" /><circle cx="14" cy="20" r="1.8" fill={o} stroke="none" /><circle cx="70" cy="20" r="1.8" fill={o} stroke="none" /></g>)],
  thermometer: [22, 96, () => (<g {...S} stroke="#B05050">
    <rect x="6" y="4" width="10" height="68" rx="5" fill="#fff" /><circle cx="11" cy="80" r="10" fill="#F26B6B" /><rect x="9" y="30" width="4" height="48" fill="#F26B6B" stroke="none" /></g>)],
  plate: [80, 80, (c, o) => (<g {...S} stroke={o}>
    <circle cx="40" cy="40" r="34" fill="#fff" /><circle cx="40" cy="40" r="25" fill={c} fillOpacity=".35" /><circle cx="40" cy="40" r="19" fill="#fff" /></g>)],
  fork: [34, 100, () => (<g {...S} stroke={GRAYD}>
    <path d="M7 6v26a10 10 0 0020 0V6M17 6v34M17 38v54" fill="none" strokeWidth="5" stroke="#DDE2E8" /><path d="M17 40v50" stroke={GRAY} strokeWidth="7" /></g>)],
  spoon: [34, 100, () => (<g {...S} stroke={GRAYD}>
    <ellipse cx="17" cy="24" rx="11" ry="18" fill="#DDE2E8" /><path d="M17 40v50" stroke={GRAY} strokeWidth="7" /></g>)],
  knife: [30, 100, () => (<g {...S} stroke={GRAYD}>
    <path d="M10 6c10 6 12 28 8 46H10z" fill="#DDE2E8" /><rect x="8" y="50" width="12" height="42" rx="5" fill={GRAY} /></g>)],
  macaron: [64, 54, (c, o) => (<g {...S} stroke={o}>
    <path d="M6 24a26 18 0 0152 0z" fill={c} /><rect x="6" y="24" width="52" height="8" rx="4" fill="#FFF6E5" /><path d="M6 32h52a26 14 0 01-52 0z" fill={c} /></g>)],
  mushroom: [64, 64, (c, o) => (<g {...S} stroke={o}>
    <rect x="22" y="32" width="20" height="26" rx="8" fill="#FFF6E5" /><path d="M6 36a26 26 0 0152 0z" fill={c} /><circle cx="22" cy="26" r="4" fill="#fff" stroke="none" /><circle cx="40" cy="20" r="3.5" fill="#fff" stroke="none" /></g>)],
  olive: [40, 40, () => (<g {...S} stroke="#2F3E2A"><circle cx="20" cy="20" r="15" fill="#3C5A34" /><circle cx="20" cy="20" r="5.5" fill="#F4D58D" /></g>)],
  pepper: [56, 66, (c, o) => (<g {...S} stroke={o}>
    <path d="M10 22c0-8 10-10 18-6 8-4 18-2 18 6 0 18-6 38-18 38S10 40 10 22z" fill={c} /><path d="M28 16c0-6 2-9 6-10" fill="none" stroke="#4FA65E" strokeWidth="5" /></g>)],
  leaf: [56, 60, () => (<g {...S} stroke="#3F8A4C"><path d="M6 52C4 22 22 6 50 6c0 28-16 46-44 46z" fill="#6BBF7A" /><path d="M8 50C22 36 34 24 46 10" fill="none" /></g>)],
  boba: [58, 96, (c, o, l) => (<g {...S} stroke={o}>
    <path d="M30 2l-4 30" stroke="#FF9E7D" strokeWidth="5" /><path d="M8 28h42l-5 62a5 5 0 01-5 4H18a5 5 0 01-5-4z" fill="#fff" fillOpacity=".92" /><path d="M10 42h38l-3 36H13z" fill={c} /><g fill="#4A3B32" stroke="none"><circle cx="20" cy="84" r="4" /><circle cx="30" cy="86" r="4" /><circle cx="40" cy="84" r="4" /></g><rect x="5" y="22" width="48" height="8" rx="4" fill={l} /></g>)],
  tin: [60, 76, (c, o) => (<g {...S} stroke={o}>
    <rect x="8" y="12" width="44" height="58" rx="7" fill={c} /><rect x="5" y="6" width="50" height="12" rx="5" fill={GRAY} /><rect x="14" y="30" width="32" height="24" rx="5" fill="#FFF6E5" /><circle cx="30" cy="42" r="6" fill={c} stroke="none" /></g>)],
  can: [50, 70, (c, o) => (<g {...S} stroke={o}>
    <rect x="6" y="10" width="38" height="52" rx="5" fill={c} /><ellipse cx="25" cy="10" rx="19" ry="5" fill={GRAY} /><rect x="6" y="28" width="38" height="18" fill="#FFF6E5" stroke="none" /><circle cx="25" cy="37" r="5" fill={c} stroke="none" /></g>)],
  box: [64, 84, (c, o) => (<g {...S} stroke={o}>
    <rect x="8" y="6" width="48" height="74" rx="5" fill={c} /><rect x="14" y="26" width="36" height="30" rx="5" fill="#FFF6E5" stroke="none" /><path d="M20 40h24M24 34l-2 12M32 34v12M40 34l2 12" stroke={c} strokeWidth="2.5" /></g>)],
  controller: [90, 60, (c, o) => (<g {...S} stroke={o}>
    <path d="M22 10h46c10 0 16 12 18 32 1 8-8 12-14 6l-8-10H26l-8 10c-6 6-15 2-14-6 2-20 8-32 18-32z" fill={c} /><path d="M26 22v14M19 29h14" stroke="#fff" strokeWidth="4" /><circle cx="62" cy="22" r="3.5" fill="#FFD166" stroke="none" /><circle cx="70" cy="30" r="3.5" fill="#6BBF7A" stroke="none" /></g>)],
  headset: [80, 80, (c, o) => (<g {...S} stroke={o}>
    <path d="M12 46C12 20 26 8 40 8s28 12 28 38" fill="none" stroke={shade(c, -0.2)} strokeWidth="6" /><rect x="6" y="40" width="18" height="30" rx="8" fill={c} /><rect x="56" y="40" width="18" height="30" rx="8" fill={c} /></g>)],
  mouse: [50, 76, (c, o) => (<g {...S} stroke={o}>
    <path d="M25 4C12 4 6 16 6 34v14c0 14 8 24 19 24s19-10 19-24V34C44 16 38 4 25 4z" fill={c} /><path d="M25 4v26M6 30h38" fill="none" /><rect x="21" y="14" width="8" height="12" rx="4" fill="#fff" /></g>)],
  keyboard: [100, 50, (c, o) => (<g {...S} stroke={o}>
    <rect x="4" y="6" width="92" height="38" rx="8" fill={c} />{[0, 1, 2].map((r) => Array.from({ length: 8 }, (_, i) => <rect key={r + '-' + i} x={11 + i * 10.5} y={12 + r * 10} width="8" height="7" rx="2" fill="#fff" fillOpacity=".85" stroke="none" />))}</g>)],
  block: [64, 64, (c, o, l) => (<g {...S} stroke={o}>
    <rect x="6" y="14" width="52" height="44" rx="8" fill={c} /><rect x="6" y="14" width="52" height="12" rx="6" fill={l} /><circle cx="20" cy="10" r="6" fill={c} /><circle cx="44" cy="10" r="6" fill={c} /><circle cx="32" cy="42" r="8" fill={shade(c, -0.15)} stroke="none" /></g>)],
  bear: [70, 76, (c, o) => (<g {...S} stroke={o}>
    <circle cx="16" cy="16" r="10" fill={c} /><circle cx="54" cy="16" r="10" fill={c} /><circle cx="35" cy="40" r="28" fill={c} /><ellipse cx="35" cy="50" rx="12" ry="9" fill="#FFF6E5" /><circle cx="26" cy="36" r="3" fill={DARK} stroke="none" /><circle cx="44" cy="36" r="3" fill={DARK} stroke="none" /><ellipse cx="35" cy="46" rx="4" ry="3" fill={DARK} stroke="none" /></g>)],
  ball: [64, 64, (c, o) => (<g {...S} stroke={o}>
    <circle cx="32" cy="32" r="26" fill={c} /><path d="M6 32h52M32 6c-12 10-12 42 0 52M32 6c12 10 12 42 0 52" fill="none" stroke="#fff" /></g>)],
  car: [90, 56, (c, o) => (<g {...S} stroke={o}>
    <path d="M6 38V28l10-4 12-14h30l12 14 14 4v10z" fill={c} /><path d="M30 14h10v10H22zM46 14h10l8 10H46z" fill="#EAF5F2" /><circle cx="26" cy="42" r="9" fill={DARK} /><circle cx="68" cy="42" r="9" fill={DARK} /><circle cx="26" cy="42" r="3.5" fill={GRAY} stroke="none" /><circle cx="68" cy="42" r="3.5" fill={GRAY} stroke="none" /></g>)],
  spool: [52, 70, (c, o, l) => (<g {...S} stroke={o}>
    <rect x="6" y="4" width="40" height="10" rx="4" fill={WOOD} /><rect x="6" y="56" width="40" height="10" rx="4" fill={WOOD} /><rect x="10" y="14" width="32" height="42" rx="3" fill={c} /><path d="M10 24h32M10 34h32M10 44h32" stroke={l} strokeOpacity=".6" /></g>)],
  button: [44, 44, (c, o) => (<g {...S} stroke={o}><circle cx="22" cy="22" r="18" fill={c} /><circle cx="22" cy="22" r="11" fill="none" /><g fill={shade(c, -0.45)} stroke="none"><circle cx="18" cy="18" r="2.2" /><circle cx="26" cy="18" r="2.2" /><circle cx="18" cy="26" r="2.2" /><circle cx="26" cy="26" r="2.2" /></g></g>)],
  gift: [70, 70, (c, o) => (<g {...S} stroke={o}>
    <rect x="8" y="26" width="54" height="40" rx="5" fill={c} /><rect x="5" y="18" width="60" height="14" rx="4" fill={shade(c, 0.15)} /><rect x="31" y="18" width="8" height="48" fill="#FFF6E5" /><path d="M35 18c-8-14-18-6-10 0zM35 18c8-14 18-6 10 0z" fill="#FFF6E5" /></g>)],
  candle: [30, 90, (c, o) => (<g {...S} stroke={o}>
    <rect x="7" y="26" width="16" height="60" rx="4" fill={c} /><path d="M15 6c6 8 6 12 0 16-6-4-6-8 0-16z" fill="#FFD166" /><path d="M10 40l12 8M10 56l12 8" stroke="#fff" strokeOpacity=".6" /></g>)],
  cake: [76, 66, (c, o) => (<g {...S} stroke={o}>
    <path d="M6 58V32L66 20v38z" fill="#FFF6E5" /><path d="M6 32L66 20" stroke={c} strokeWidth="9" /><circle cx="36" cy="22" r="6" fill="#F26B6B" /><path d="M6 46h60" stroke={c} strokeOpacity=".6" /></g>)],
  hat: [84, 60, (c, o) => (<g {...S} stroke={o}>
    <path d="M14 38C14 14 28 6 42 6s28 8 28 32z" fill={c} /><path d="M10 38h60c8 0 12 6 12 12H10c-2-6 0-12 0-12z" fill={shade(c, -0.2)} /></g>)],
  photo: [64, 76, (c, o) => (<g {...S} stroke={o}>
    <rect x="6" y="4" width="52" height="68" rx="3" fill="#fff" /><rect x="12" y="10" width="40" height="40" fill={c} /><circle cx="26" cy="24" r="5" fill="#FFF6E5" stroke="none" /><path d="M12 50l14-14 10 8 8-6 8 8v4z" fill={shade(c, -0.25)} stroke="none" /></g>)],
  sponge: [80, 56, () => (<g {...S} stroke="#B58B3E"><rect x="6" y="8" width="68" height="40" rx="10" fill="#FFD966" /><rect x="6" y="34" width="68" height="14" rx="7" fill="#7BC77F" stroke="#3F8A4C" /><g fill="#B58B3E" stroke="none"><circle cx="20" cy="20" r="2.5" /><circle cx="40" cy="16" r="2" /><circle cx="56" cy="22" r="2.5" /><circle cx="32" cy="26" r="2" /></g></g>)],
  bearcloth: [80, 80, () => (<g {...S} stroke="#8A5A3C"><circle cx="16" cy="16" r="11" fill="#C98F63" /><circle cx="64" cy="16" r="11" fill="#C98F63" /><circle cx="40" cy="44" r="32" fill="#D9A06F" /><ellipse cx="40" cy="54" rx="14" ry="10" fill="#FFF6E5" /><circle cx="28" cy="40" r="3.2" fill={DARK} stroke="none" /><circle cx="52" cy="40" r="3.2" fill={DARK} stroke="none" /><ellipse cx="40" cy="50" rx="4.5" ry="3.2" fill={DARK} stroke="none" /></g>)],
  catbrush: [80, 80, () => (<g {...S} stroke="#7A6A8A"><path d="M10 10l16 10M70 10L54 20" stroke="#A99BC4" strokeWidth="9" /><ellipse cx="40" cy="46" rx="32" ry="28" fill="#CDBFE8" /><path d="M20 50h14M46 50h14M34 60l6 4 6-4" fill="none" stroke={DARK} /><circle cx="27" cy="44" r="3" fill={DARK} stroke="none" /><circle cx="53" cy="44" r="3" fill={DARK} stroke="none" /><path d="M6 52h-2M6 58h-2M74 52h2M74 58h2" stroke="#7A6A8A" /></g>)],
  duckbrush: [80, 80, () => (<g {...S} stroke="#B58B3E"><path d="M30 8c8-6 20 0 18 10" fill="none" stroke="#F2A93B" strokeWidth="5" /><ellipse cx="40" cy="48" rx="32" ry="28" fill="#FFE27A" /><path d="M14 40c-8-2-10 6-4 8M66 40c8-2 10 6 4 8" fill="#FFD04A" /><circle cx="28" cy="40" r="3.2" fill={DARK} stroke="none" /><circle cx="52" cy="40" r="3.2" fill={DARK} stroke="none" /><path d="M30 50c4-4 16-4 20 0l-4 8H34z" fill="#FF9E5E" stroke="#C26A2C" /></g>)],
  berrycloth: [80, 84, () => (<g {...S} stroke="#B23A48"><path d="M28 12c6 4 18 4 24 0M40 4v10" stroke="#3F8A4C" strokeWidth="4" fill="none" /><path d="M10 26c0-10 16-12 30-8 14-4 30-2 30 8 0 30-20 52-30 56C30 78 10 56 10 26z" fill="#F26B6B" /><g fill="#FFE9A8" stroke="none"><ellipse cx="28" cy="38" rx="2.5" ry="4" /><ellipse cx="50" cy="38" rx="2.5" ry="4" /><ellipse cx="39" cy="52" rx="2.5" ry="4" /><ellipse cx="30" cy="62" rx="2.2" ry="3.5" /><ellipse cx="50" cy="62" rx="2.2" ry="3.5" /></g></g>)],
  rainbrush: [90, 70, () => (<g {...S} stroke="#7A6A8A"><rect x="4" y="30" width="82" height="16" rx="8" fill="#FFF6E5" /><path d="M10 18c0-6 6-8 12-8h46c6 0 12 2 12 8v14H10z" fill="#F26B6B" /><path d="M10 25h70" stroke="#FFD166" strokeWidth="5" /><path d="M10 31h70" stroke="#6BBF7A" strokeWidth="5" /><path d="M10 37h70" stroke="#5DB7DE" strokeWidth="4" /><path d="M16 46v14M30 46v16M45 46v18M60 46v16M74 46v14" stroke="#B68CDB" strokeWidth="4" /></g>)],
  bin: [80, 90, () => (<g {...S} stroke="#5E6B78"><path d="M16 22h48l-5 60a6 6 0 01-6 5H27a6 6 0 01-6-5z" fill="#AAB6C2" /><rect x="10" y="12" width="60" height="12" rx="6" fill="#8E9CAA" /><rect x="32" y="5" width="16" height="8" rx="3" fill="#8E9CAA" /><path d="M30 34v42M40 34v42M50 34v42" stroke="#fff" strokeOpacity=".5" /></g>)],
  crumb: [30, 30, (c, o) => (<g {...S} stroke={o} strokeWidth="2"><path d="M6 16c0-8 8-10 14-8 6 2 6 10 2 14-6 4-16 2-16-6z" fill={c} /></g>)],
  towel: [90, 56, (c, o) => (<g {...S} stroke={o}><rect x="6" y="8" width="78" height="40" rx="6" fill={c} /><path d="M6 20h78M6 36h78" stroke="#fff" strokeOpacity=".7" strokeWidth="4" /></g>)],
  soap: [70, 46, (c, o) => (<g {...S} stroke={o}><rect x="6" y="8" width="58" height="32" rx="14" fill={c} /><path d="M18 18c3-3 7-3 10-1" fill="none" stroke="#fff" strokeWidth="3.5" /></g>)],
  rice: [66, 84, (c, o) => (<g {...S} stroke={o}><path d="M8 14c8-8 42-8 50 0l4 64a6 6 0 01-6 6H10a6 6 0 01-6-6z" fill={c} /><ellipse cx="33" cy="48" rx="15" ry="17" fill="#FFF6E5" stroke="none" /><path d="M26 48c2-6 10-6 14 0" fill="none" stroke={c} strokeWidth="3.5" /></g>)],
  foam: [60, 60, () => (<g fill="#fff" stroke="#BFD9E6" strokeWidth="2"><circle cx="22" cy="34" r="14" /><circle cx="40" cy="30" r="16" /><circle cx="32" cy="18" r="11" /></g>)],
}

export const spriteKeys = Object.keys(D)
export function spriteBox(k: string): [number, number] { const d = D[k] ?? D.block; return [d[0], d[1]] }

interface Props { k: string; c?: string; h?: number; w?: number; className?: string; style?: React.CSSProperties }
/** Renders a sprite; `h` = rendered height in px, or `w` for width. When both given, fits inside. */
export function ItemSprite({ k, c = '#6BBF7A', h, w, className, style }: Props) {
  const d = D[k] ?? D.block
  const [vw, vh, draw] = d
  let H = h ?? 0, W = w ?? 0
  if (h && w) { const sc = Math.min(w / vw, h / vh); H = vh * sc; W = vw * sc }
  else if (h) W = (h * vw) / vh
  else if (w) H = (w * vh) / vw
  else { H = vh; W = vw }
  return (
    <svg viewBox={`0 0 ${vw} ${vh}`} width={W} height={H} className={className} style={{ display: 'block', overflow: 'visible', filter: 'drop-shadow(-1.5px 2.5px 1.5px rgba(92,68,52,.22))', ...style }}>
      {draw(c, shade(c, -0.38), shade(c, 0.55))}
    </svg>
  )
}
