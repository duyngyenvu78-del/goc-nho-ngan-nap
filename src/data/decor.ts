import { LEVELS, chapterOf } from './levels'

export type DecorKind = 'desk' | 'tool' | 'asmr' | 'fx'
export const KINDS: DecorKind[] = ['desk', 'tool', 'asmr', 'fx']
export interface DecorItem {
  id: string; kind: DecorKind; price: number
  /** short, cute Vietnamese name shown under the card */
  name: string
  sprite?: string; asmrId?: string; fxId?: string
  /** `trial`: watch 1 ad to try it for 1 level · `progress`: watch `adNeed` ads to unlock it for good */
  adMode: 'trial' | 'progress'; adNeed: number
}
const item = (id: string, kind: DecorKind, price: number, name: string, extra: Partial<DecorItem> = {}): DecorItem => ({
  id, kind, price, name, adMode: price > 250 ? 'progress' : 'trial', adNeed: price > 250 ? (price >= 400 ? 3 : 2) : 0, ...extra,
})

export const DECOR: DecorItem[] = [
  item('desk_oak', 'desk', 0, 'Gỗ sồi ấm'),
  item('desk_terrazzo', 'desk', 150, 'Đá Terrazzo'),
  item('desk_checker', 'desk', 200, 'Khăn caro hồng'),
  item('desk_walnut', 'desk', 280, 'Gỗ óc chó tối'),
  item('desk_picnic', 'desk', 340, 'Cỏ picnic pastel'),
  item('desk_marble', 'desk', 420, 'Đá cẩm thạch mint'),

  item('tool_sponge', 'tool', 0, 'Bọt biển vàng', { sprite: 'sponge' }),
  item('tool_bear', 'tool', 120, 'Khăn gấu bông', { sprite: 'bearcloth' }),
  item('tool_cat', 'tool', 180, 'Bàn chải mèo tím', { sprite: 'catbrush' }),
  item('tool_duck', 'tool', 240, 'Chổi lông vịt con', { sprite: 'duckbrush' }),
  item('tool_berry', 'tool', 320, 'Khăn dâu tây', { sprite: 'berrycloth' }),
  item('tool_rainbow', 'tool', 440, 'Cọ cầu vồng', { sprite: 'rainbrush' }),

  item('asmr_none', 'asmr', 0, 'Tắt âm phụ'),
  item('asmr_rain', 'asmr', 250, 'Tiếng mưa rơi', { asmrId: 'rain' }),
  item('asmr_music', 'asmr', 300, 'Hộp nhạc ngọt ngào', { asmrId: 'musicbox' }),
  item('asmr_ocean', 'asmr', 360, 'Sóng biển êm', { asmrId: 'ocean' }),
  item('asmr_forest', 'asmr', 420, 'Rừng chim hót', { asmrId: 'forest' }),
  item('asmr_tea', 'asmr', 480, 'Quán trà ấm', { asmrId: 'tea' }),

  item('fx_star', 'fx', 0, 'Lấp lánh sao', { fxId: 'star' }),
  item('fx_heart', 'fx', 100, 'Trái tim hồng', { fxId: 'heart' }),
  item('fx_bubble', 'fx', 160, 'Bong bóng xà phòng', { fxId: 'bubble' }),
  item('fx_petal', 'fx', 240, 'Cánh hoa anh đào', { fxId: 'petal' }),
  item('fx_firework', 'fx', 330, 'Pháo hoa kẹo ngọt', { fxId: 'firework' }),
  item('fx_glitter', 'fx', 450, 'Kim tuyến cầu vồng', { fxId: 'glitter' }),
]

export const DEFAULT_OF: Record<DecorKind, string> = { desk: 'desk_oak', tool: 'tool_sponge', asmr: 'asmr_none', fx: 'fx_star' }
export const byId = (id: string) => DECOR.find((d) => d.id === id)

interface DecorSave { unlockedDecor: string[]; trial: Record<string, number>; equipped: Record<DecorKind, string> }
/** owned for good, or currently on a rewarded "try it" trial */
export const isOwned = (s: DecorSave, id: string) => s.unlockedDecor.includes(id) || (s.trial[id] ?? 0) > 0
/** the equipped item of a kind — falls back to the free default once a trial has run out */
export const equippedOf = (s: DecorSave, kind: DecorKind): DecorItem => {
  const d = byId(s.equipped[kind])
  return d && isOwned(s, d.id) ? d : byId(DEFAULT_OF[kind])!
}
export const toolSprite = (id: string) => byId(id)?.sprite ?? 'sponge'

// ---- where each category is used (derived from levels.ts, never hard-coded) ----
export const CLEAN_LEVELS = LEVELS.filter((l) => l.tags.includes('CLEAN')).map((l) => l.id)
export const DESK_LEVELS = LEVELS.filter((l) => chapterOf(l.id) === 1).map((l) => l.id)
const range = (ids: number[]) => (ids.length ? `${ids[0]}–${ids[ids.length - 1]}` : '')

export const KIND_META: Record<DecorKind, { title: string; sub: string; icon: string }> = {
  desk: { title: 'Mặt bàn', sub: `Đổi nền bàn chơi • Dùng ở Màn ${range(DESK_LEVELS)} và màn hình chính`, icon: 'album' },
  tool: { title: 'Dụng cụ lau dọn', sub: `Dùng ở các màn lau: Màn ${CLEAN_LEVELS.join(', ')}`, icon: 'reset' },
  asmr: { title: 'Âm thanh thư giãn', sub: 'Phát nền êm dịu trong mọi màn', icon: 'sound' },
  fx: { title: 'Hiệu ứng xếp đúng', sub: 'Hiệu ứng bay ra khi đặt đồ khớp', icon: 'sparkle' },
}

/** "Có thể dùng ở Màn X" — the next level (from where the player is) where this kind of item shows up. */
export function usableAt(kind: DecorKind, current: number): string {
  const next = (ids: number[]) => ids.find((i) => i >= current) ?? ids[0]
  if (kind === 'tool') return `Có thể dùng ở Màn ${next(CLEAN_LEVELS)}`
  if (kind === 'desk') return `Có thể dùng ở Màn ${next(DESK_LEVELS)}`
  return `Có thể dùng ở Màn ${Math.min(current, LEVELS.length)}`
}
