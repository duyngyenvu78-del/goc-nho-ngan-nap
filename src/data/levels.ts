import type { CleanStage, FinishStage, GridStage, ItemDef, LevelDef, RuleGroup, RuleStage, SlotStage } from '../types/game'

const RB = ['#F26B6B', '#FF9E5E', '#FFD166', '#6BBF7A', '#5DB7DE', '#7B8CDE', '#B68CDB']
const PASTEL = ['#F7A8A0', '#F9C784', '#F5E08A', '#A8D8A0', '#9ACFE8', '#B9B2E8', '#EBB0D4', '#C8E0C0']
const BRIGHT = ['#F26B6B', '#FF9E5E', '#FFD166', '#6BBF7A', '#5DB7DE', '#7B8CDE', '#B68CDB', '#F59BC0']

function hsl(h: number, s: number, l: number) {
  s /= 100; l /= 100
  const k = (n: number) => (n + h / 30) % 12
  const a = s * Math.min(l, 1 - l)
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))
  const x = (v: number) => Math.round(v * 255).toString(16).padStart(2, '0')
  return `#${x(f(0))}${x(f(8))}${x(f(4))}`
}
const gradient = (n: number, h0: number, h1: number, s = 70, l = 58) =>
  Array.from({ length: n }, (_, i) => hsl(h0 + ((h1 - h0) * i) / Math.max(1, n - 1), s, l))

const slot = (cols: number, items: ItemDef[]): SlotStage => ({ type: 'SLOT', cols, items })
const grid = (cols: number, rows: number, fill: number, seed: number, sprites: string[], palette = BRIGHT): GridStage => ({ type: 'GRID', cols, rows, fill, seed, sprites, palette })
const order = (items: ItemDef[], rows: number[]): RuleStage => ({ type: 'RULE', mode: 'order', items, rows })
const groups = (gs: RuleGroup[], items: ItemDef[]): RuleStage => ({ type: 'RULE', mode: 'groups', items, groups: gs })
const wipe = (mess: CleanStage['mess'] = 'dirt'): CleanStage => ({ type: 'CLEAN', mode: 'wipe', mess })
const sweep = (n: number, mess: CleanStage['mess'] = 'dust'): CleanStage => ({ type: 'CLEAN', mode: 'sweep', n, mess })
const fin = (variant: FinishStage['variant']): FinishStage => ({ type: 'FINISH', variant })
const it = (k: string, c: string, extra: Partial<ItemDef> = {}): ItemDef => ({ k, c, ...extra })
const sized = (k: string, cols: string[], sizes: number[]) => sizes.map((s, i) => it(k, cols[i % cols.length], { s, v: s }))
const ramp = (k: string, cols: string[], extra: Partial<ItemDef> = {}) => cols.map((c, i) => it(k, c, { v: i, ...extra }))

const RAW_LEVELS: LevelDef[] = [
  // ---------------- Chapter 1 — Góc Học Tập ----------------
  { id: 1, title: 'Hộp bút mini', tags: 'SLOT', cover: 'pen', stages: [slot(3, [it('pen', '#F26B6B'), it('pencil', '#FFD166'), it('marker', '#5DB7DE'), it('eraser', '#6BBF7A'), it('scissors', '#FF9E5E'), it('ruler', '#F4D58D')])] },
  { id: 2, title: 'Khay hộp cơm Bento', tags: 'GRID', cover: 'egg', stages: [grid(4, 4, 0.9, 11, ['apple', 'carrot', 'egg', 'cookie', 'tomato', 'broccoli'], PASTEL)] },
  { id: 3, title: 'Giá bút màu cầu vồng', tags: 'RULE', cover: 'crayon', stages: [order(ramp('crayon', RB), [7])] },
  { id: 4, title: 'Kệ gia vị nhà bếp', tags: 'RULE', cover: 'jar', stages: [order(sized('jar', ['#F26B6B', '#FFD166', '#6BBF7A', '#FF9E5E', '#B68CDB', '#5DB7DE', '#C98F63', '#F59BC0'], [0.62, 0.7, 0.78, 0.86, 0.94, 1.02, 1.1, 1.18]), [4, 4])] },
  { id: 5, title: 'Lau mặt bàn học', tags: 'CLEAN+SLOT', cover: 'sponge', surface: 'desk', stages: [wipe('dirt'), slot(3, [it('notebook', '#6BBF7A'), it('pen', '#5DB7DE'), it('cup', '#FF9E7D'), it('clip', '#C9CFD6'), it('book', '#B68CDB'), it('lamp', '#FFD166')])] },
  { id: 6, title: 'Vali du lịch cuối tuần', tags: 'GRID', cover: 'shirt', stages: [grid(6, 7, 0.88, 66, ['shirt', 'sock', 'shoe', 'tube', 'book', 'camera', 'hat'], BRIGHT), fin('zip')] },
  { id: 7, title: 'Ngăn kéo bàn trang điểm', tags: 'SLOT+RULE', cover: 'lipstick', stages: [slot(3, [it('lipstick', '#E8607F'), it('brush', '#F7B6C8'), it('compact', '#B68CDB'), it('perfume', '#9ACFE8'), it('tube', '#FF9E7D'), it('soap', '#A8D8A0')]), order(ramp('lipstick', ['#F7B6C8', '#F28CA8', '#E8607F', '#D63D5E', '#A8213F']), [5])] },
  { id: 8, title: 'Hộp dụng cụ sửa chữa', tags: 'RULE+SLOT', cover: 'hammer', stages: [order(sized('wrench', ['#5DB7DE', '#F26B6B', '#FFD166', '#6BBF7A', '#B68CDB'], [0.6, 0.72, 0.84, 0.96, 1.08]), [5]), slot(3, [it('hammer', '#F26B6B'), it('screwdriver', '#FFD166'), it('screwdriver', '#5DB7DE'), it('wrench', '#6BBF7A'), it('ruler', '#F4D58D'), it('tin', '#FF9E5E')])] },
  { id: 9, title: 'Tủ thuốc gia đình', tags: 'CLEAN+RULE', cover: 'pill', stages: [wipe('dirt'), groups([{ cat: 'pill', icon: 'pill' }, { cat: 'syrup', icon: 'syrup' }, { cat: 'aid', icon: 'bandage' }], [it('pill', '#F26B6B', { cat: 'pill' }), it('pill', '#5DB7DE', { cat: 'pill' }), it('pill', '#6BBF7A', { cat: 'pill' }), it('syrup', '#F26B6B', { cat: 'syrup' }), it('syrup', '#FFD166', { cat: 'syrup' }), it('syrup', '#6BBF7A', { cat: 'syrup' }), it('bandage', '#F5C9A0', { cat: 'aid' }), it('bandage', '#9ACFE8', { cat: 'aid' }), it('thermometer', '#F26B6B', { cat: 'aid' })])] },
  { id: 10, title: 'Góc phòng tổng hợp', tags: 'CLEAN+GRID+RULE', cover: 'lamp', surface: 'desk', stages: [wipe('dirt'), grid(5, 5, 0.9, 100, ['book', 'notebook', 'cup', 'camera', 'bear'], PASTEL), order(ramp('book', gradient(6, 0, 280)), [6]), fin('lamp')] },

  // ---------------- Chapter 2 — Nhà Bếp & Siêu Thị ----------------
  { id: 11, title: 'Cửa tủ lạnh', tags: 'RULE+SLOT', cover: 'milk', surface: 'counter', stages: [order(sized('bottle', ['#6BBF7A', '#F26B6B', '#FFD166', '#5DB7DE', '#B68CDB'], [0.62, 0.74, 0.86, 0.98, 1.1]), [5]), slot(3, [it('milk', '#5DB7DE'), it('yogurt', '#F59BC0'), it('jar', '#C95F5F'), it('bottle', '#FF9E5E'), it('butter', '#FFD966'), it('egg', '#F7E2C5')])] },
  { id: 12, title: 'Khay trứng & bơ', tags: 'SLOT', cover: 'egg', surface: 'counter', stages: [slot(4, [...Array.from({ length: 6 }, () => it('egg', '#F7E2C5')), it('butter', '#FFD966'), it('butter', '#FFD966')])] },
  { id: 13, title: 'Ngăn kéo dao muỗng nĩa', tags: 'RULE', cover: 'fork', surface: 'counter', stages: [groups([{ cat: 'fork', icon: 'fork' }, { cat: 'spoon', icon: 'spoon' }, { cat: 'knife', icon: 'knife' }], ['fork', 'spoon', 'knife'].flatMap((k) => Array.from({ length: 3 }, () => it(k, '#C9CFD6', { cat: k }))))] },
  { id: 14, title: 'Hộp bánh quy & Macaron', tags: 'GRID', cover: 'macaron', surface: 'counter', stages: [grid(5, 5, 0.9, 14, ['cookie', 'macaron'], ['#D9A06F', '#F7A8A0', '#A8D8A0', '#B9B2E8', '#F5E08A'])] },
  { id: 15, title: 'Kệ chén dĩa vừa rửa xong', tags: 'CLEAN+RULE', cover: 'plate', surface: 'counter', stages: [wipe('foam'), order(sized('plate', ['#9ACFE8', '#F7A8A0', '#A8D8A0'], [0.6, 0.7, 0.8, 0.9, 1.0, 1.1]), [3, 3])] },
  { id: 16, title: 'Tủ lạnh đại gia đình', tags: 'GRID', cover: 'cheese', surface: 'counter', stages: [grid(6, 8, 0.88, 160, ['milk', 'tomato', 'cheese', 'bread', 'egg', 'apple', 'carrot', 'yogurt'], BRIGHT), fin('door')] },
  { id: 17, title: 'Khay nguyên liệu pizza', tags: 'SLOT', cover: 'mushroom', surface: 'counter', stages: [slot(4, [it('tomato', '#F26B6B'), it('tomato', '#F26B6B'), it('mushroom', '#C98F63'), it('mushroom', '#C98F63'), it('olive', '#3C5A34'), it('olive', '#3C5A34'), it('pepper', '#FFD166'), it('leaf', '#6BBF7A')])] },
  { id: 18, title: 'Giỏ đi chợ thông minh', tags: 'GRID+RULE', cover: 'carrot', surface: 'counter', stages: [grid(5, 6, 0.9, 180, ['apple', 'carrot', 'bread', 'milk', 'broccoli', 'egg'], BRIGHT), groups([{ cat: 'fruit', icon: 'apple' }, { cat: 'veg', icon: 'carrot' }, { cat: 'dairy', icon: 'milk' }], [it('apple', '#F26B6B', { cat: 'fruit' }), it('apple', '#9BD36B', { cat: 'fruit' }), it('tomato', '#F26B6B', { cat: 'fruit' }), it('carrot', '#FF9E5E', { cat: 'veg' }), it('broccoli', '#6BBF7A', { cat: 'veg' }), it('pepper', '#FFD166', { cat: 'veg' }), it('milk', '#5DB7DE', { cat: 'dairy' }), it('cheese', '#FFD166', { cat: 'dairy' }), it('butter', '#FFD966', { cat: 'dairy' })])] },
  { id: 19, title: 'Quầy pha chế trà sữa', tags: 'CLEAN+SLOT+RULE', cover: 'boba', surface: 'counter', stages: [wipe('foam'), slot(3, [it('boba', '#D9A06F'), it('tin', '#6BBF7A'), it('syrup', '#F26B6B'), it('cup', '#5DB7DE'), it('jar', '#FFD166'), it('bottle', '#F59BC0')]), order(ramp('boba', ['#6B4A34', '#9C6B48', '#C98F63', '#E3B98F', '#F3DDC2']), [5])] },
  { id: 20, title: 'Tủ đồ khô & Đóng cửa', tags: 'GRID+RULE', cover: 'can', surface: 'counter', stages: [grid(6, 6, 0.88, 200, ['can', 'box', 'rice', 'tin', 'jar', 'bottle'], PASTEL), groups([{ cat: 'can', icon: 'can' }, { cat: 'box', icon: 'box' }, { cat: 'rice', icon: 'rice' }], ['can', 'box', 'rice'].flatMap((k, i) => Array.from({ length: 3 }, (_, j) => it(k, [BRIGHT[(i * 3 + j) % 8]][0], { cat: k })))), fin('door')] },

  // ---------------- Chapter 3 — Đời Sống & Thử Thách ----------------
  { id: 21, title: 'Hộp màu vẽ họa sĩ', tags: 'SLOT+RULE', cover: 'tube', surface: 'wood', stages: [slot(4, [it('brush', '#F26B6B'), it('brush', '#5DB7DE'), it('pencil', '#FFD166'), it('eraser', '#6BBF7A')]), order(ramp('tube', gradient(12, 0, 300, 75, 58)), [6, 6])] },
  { id: 22, title: 'Góc tắm gội & Skincare', tags: 'CLEAN+RULE', cover: 'soap', surface: 'wood', stages: [wipe('foam'), groups([{ cat: 'bottle', icon: 'bottle' }, { cat: 'tube', icon: 'tube' }, { cat: 'soap', icon: 'soap' }], [it('bottle', '#5DB7DE', { cat: 'bottle' }), it('bottle', '#F59BC0', { cat: 'bottle' }), it('bottle', '#A8D8A0', { cat: 'bottle' }), it('tube', '#FF9E5E', { cat: 'tube' }), it('tube', '#B68CDB', { cat: 'tube' }), it('tube', '#6BBF7A', { cat: 'tube' }), it('soap', '#F7B6C8', { cat: 'soap' }), it('soap', '#9ACFE8', { cat: 'soap' }), it('soap', '#F5E08A', { cat: 'soap' })])] },
  { id: 23, title: 'Khay đồ chơi xếp khối', tags: 'GRID', cover: 'block', surface: 'grass', stages: [grid(6, 6, 0.95, 230, ['block', 'bear', 'ball', 'car'], BRIGHT)] },
  { id: 24, title: 'Bàn làm việc của Gamer', tags: 'SLOT+CLEAN+RULE', cover: 'controller', surface: 'wood', stages: [slot(3, [it('controller', '#7B8CDE'), it('headset', '#F26B6B'), it('mouse', '#4A5568'), it('keyboard', '#6B7A99'), it('cup', '#FF9E7D'), it('lamp', '#B68CDB')]), sweep(7, 'dust'), order(ramp('ball', gradient(7, 180, 320, 85, 60)), [7])] },
  { id: 25, title: 'Tủ giày gia đình', tags: 'RULE+SLOT', cover: 'shoe', surface: 'wood', stages: [order(sized('shoe', ['#5DB7DE', '#F26B6B', '#6BBF7A', '#FFD166', '#B68CDB', '#FF9E5E', '#F59BC0', '#7B8CDE'], [0.55, 0.63, 0.71, 0.79, 0.87, 0.95, 1.03, 1.11]), [4, 4]), slot(3, [it('shoe', '#4A5568'), it('sock', '#F26B6B'), it('hat', '#5DB7DE'), it('tube', '#FFD166'), it('box', '#C98F63'), it('brush', '#F59BC0')])] },
  { id: 26, title: 'Ký ức trong hộp đồ cũ', tags: 'CLEAN+GRID', cover: 'photo', surface: 'wood', stages: [sweep(8, 'dust'), grid(7, 6, 0.9, 260, ['photo', 'book', 'button', 'camera', 'bear', 'spool'], PASTEL)] },
  { id: 27, title: 'Bàn tiệc sinh nhật', tags: 'SLOT+RULE', cover: 'cake', surface: 'grass', stages: [slot(4, [it('plate', '#F59BC0'), it('plate', '#F59BC0'), it('cup', '#5DB7DE'), it('cup', '#5DB7DE'), it('cake', '#F59BC0'), it('gift', '#B68CDB'), it('candle', '#FFD166'), it('candle', '#FFD166')]), groups([{ cat: 'plate', icon: 'plate' }, { cat: 'gift', icon: 'gift' }, { cat: 'candle', icon: 'candle' }], [it('plate', '#9ACFE8', { cat: 'plate' }), it('plate', '#F7A8A0', { cat: 'plate' }), it('plate', '#A8D8A0', { cat: 'plate' }), it('gift', '#F26B6B', { cat: 'gift' }), it('gift', '#5DB7DE', { cat: 'gift' }), it('gift', '#FFD166', { cat: 'gift' }), it('candle', '#F26B6B', { cat: 'candle' }), it('candle', '#6BBF7A', { cat: 'candle' }), it('candle', '#B68CDB', { cat: 'candle' })])] },
  { id: 28, title: 'Hộp may vá của bà', tags: 'SLOT+RULE', cover: 'spool', surface: 'wood', stages: [slot(3, [it('scissors', '#F26B6B'), it('ruler', '#F4D58D'), it('button', '#5DB7DE'), it('button', '#F59BC0'), it('spool', '#6BBF7A'), it('spool', '#FFD166')]), order(ramp('spool', gradient(6, 340, 120, 65, 60)), [6])] },
  { id: 29, title: 'Gấp đồ vào tủ quần áo', tags: 'GRID+RULE', cover: 'shirt', surface: 'wood', stages: [grid(6, 6, 0.9, 290, ['shirt', 'sock', 'hat', 'towel', 'shoe'], PASTEL), order(ramp('shirt', gradient(6, 200, 20, 65, 62)), [6])] },
  { id: 30, title: 'Cốp xe cắm trại cuối tuần', tags: 'CLEAN+GRID', cover: 'car', surface: 'grass', stages: [sweep(6, 'dust'), grid(8, 8, 0.88, 300, ['tin', 'ball', 'bear', 'can', 'box', 'towel', 'bottle', 'car'], BRIGHT), fin('trunk')] },
]

/** Kid-friendly countdown per level (seconds). Every level is timed; players can hide timers via Settings → Chế độ Thư Giãn. */
const TIME_LIMITS: Record<number, number> = {
  1: 90, 2: 110, 3: 110, 4: 120, 5: 135, 6: 140, 7: 135, 8: 140, 9: 150, 10: 180,
  11: 150, 12: 150, 13: 150, 14: 150, 15: 165, 16: 210, 17: 175, 18: 175, 19: 175, 20: 210,
  21: 195, 22: 195, 23: 195, 24: 195, 25: 220, 26: 225, 27: 225, 28: 225, 29: 225, 30: 270,
}
export const LEVELS: LevelDef[] = RAW_LEVELS.map((l) => ({ ...l, timeLimitSec: TIME_LIMITS[l.id] }))

export const TOTAL_LEVELS = LEVELS.length
export const MAX_STARS = TOTAL_LEVELS * 3
export const chapterOf = (id: number) => (id <= 10 ? 1 : id <= 20 ? 2 : 3)

/** Quick bonus level unlocked every 5 cleared levels. */
export const MYSTERY_LEVEL: LevelDef = {
  id: 0, title: 'Hộp Mù', tags: 'SLOT', cover: 'gift',
  stages: [slot(3, [it('gift', '#F26B6B'), it('bear', '#C98F63'), it('ball', '#5DB7DE'), it('cake', '#F59BC0'), it('macaron', '#B68CDB'), it('candle', '#FFD166')])],
}
