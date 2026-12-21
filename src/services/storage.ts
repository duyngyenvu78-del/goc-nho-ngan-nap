import type { SaveData } from '../types/game'

const KEY = 'goc-nho-ngan-nap/save'

export const todayStr = () => new Date().toISOString().slice(0, 10)

export function defaultSave(): SaveData {
  return {
    v: 1, played: false, current: 1, best: {}, stars: 0, coins: 0, hints: 1,
    unlockedDecor: ['desk_oak', 'tool_sponge', 'asmr_none', 'fx_star'],
    equipped: { desk: 'desk_oak', tool: 'tool_sponge', asmr: 'asmr_none', fx: 'fx_star' },
    stickyNotes: { date: todayStr(), prog: [0, 0, 0], claimed: [false, false, false] },
    parcelDate: '', mystery: 0,
    settings: { bgm: true, sfx: true, haptics: true, dark: false, speed: false, relaxedMode: false, masterVolume: 0.85, bgmVolume: 0.65, sfxVolume: 0.95 },
    removeAds: false, adProg: {}, trial: {}, gift: { date: todayStr(), used: 0 },
    tutorial: { drag: false, rotate: false, clean: false },
  }
}

export function loadSave(): SaveData {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return defaultSave()
    const d = defaultSave(); const p = JSON.parse(raw) as Partial<SaveData>
    const s: SaveData = { ...d, ...p, settings: { ...d.settings, ...p.settings }, equipped: { ...d.equipped, ...p.equipped }, tutorial: { ...d.tutorial, ...p.tutorial } }
    if (!s.unlockedDecor.includes('fx_star')) s.unlockedDecor = [...s.unlockedDecor, 'fx_star']
    if (s.gift.date !== todayStr()) s.gift = d.gift
    if (s.stickyNotes.date !== todayStr()) s.stickyNotes = d.stickyNotes
    return s
  } catch { return defaultSave() }
}

export function writeSave(s: SaveData) {
  try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* quota */ }
}

export function clearSave() { try { localStorage.removeItem(KEY) } catch { /* */ } }
