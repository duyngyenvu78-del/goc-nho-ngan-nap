export type DecorKind = 'desk' | 'tool' | 'asmr'
export interface DecorItem { id: string; kind: DecorKind; price: number; sprite?: string; asmrId?: string }
export const DECOR: DecorItem[] = [
  { id: 'desk_oak', kind: 'desk', price: 0 },
  { id: 'desk_terrazzo', kind: 'desk', price: 150 },
  { id: 'desk_checker', kind: 'desk', price: 200 },
  { id: 'tool_sponge', kind: 'tool', price: 0, sprite: 'sponge' },
  { id: 'tool_bear', kind: 'tool', price: 120, sprite: 'bearcloth' },
  { id: 'tool_cat', kind: 'tool', price: 180, sprite: 'catbrush' },
  { id: 'asmr_none', kind: 'asmr', price: 0 },
  { id: 'asmr_rain', kind: 'asmr', price: 250, asmrId: 'rain' },
  { id: 'asmr_music', kind: 'asmr', price: 300, asmrId: 'musicbox' },
]
export const toolSprite = (id: string) => DECOR.find((d) => d.id === id)?.sprite ?? 'sponge'
