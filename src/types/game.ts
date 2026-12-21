export type SpriteKey = string

export interface ItemDef {
  k: SpriteKey
  c: string // main color
  s?: number // relative size (0.5 - 1.3)
  v?: number // sort value
  cat?: string // category
}

export interface SlotStage { type: 'SLOT'; items: ItemDef[]; cols: number }
export interface GridStage {
  type: 'GRID'; cols: number; rows: number; fill: number; seed: number
  sprites: SpriteKey[]; palette: string[]
}
export interface RuleGroup { cat: string; icon: SpriteKey }
export interface RuleStage {
  type: 'RULE'; mode: 'order' | 'groups'; items: ItemDef[]
  rows?: number[] // order mode: slots per shelf
  groups?: RuleGroup[] // groups mode
}
export interface CleanStage { type: 'CLEAN'; mode: 'wipe' | 'sweep'; n?: number; mess?: 'dirt' | 'foam' | 'dust' }
export type FinishVariant = 'zip' | 'lamp' | 'door' | 'trunk'
export interface FinishStage { type: 'FINISH'; variant: FinishVariant }
export type Stage = SlotStage | GridStage | RuleStage | CleanStage | FinishStage

export type Surface = 'desk' | 'counter' | 'wood' | 'grass'

export interface LevelDef {
  id: number
  title: string
  tags: string
  cover: SpriteKey
  surface?: Surface
  /** countdown in seconds; undefined = untimed (relaxed) */
  timeLimitSec?: number
  stages: Stage[]
}

export interface EngineHandle {
  undo: () => void
  reset: () => void
  hint: () => void
}

export interface EngineProps<S> {
  stage: S
  toLocal: (cx: number, cy: number) => { x: number; y: number }
  scale: number
  onProgress: (done: number, total: number) => void
  onDone: () => void
  onAction: (kind: 'move' | 'undo' | 'reset' | 'hint') => void
  tutorial: { drag: boolean; rotate: boolean; clean: boolean }
  markTutorial: (k: 'drag' | 'rotate' | 'clean') => void
  toolSprite: string
  locked: boolean
  /** restored engine snapshot (from a level draft) */
  initial?: unknown
  /** called with a fresh snapshot after every state change */
  onState?: (snap: unknown) => void
}

export interface Settings { bgm: boolean; sfx: boolean; haptics: boolean; dark: boolean; speed: boolean; relaxedMode: boolean; masterVolume: number; bgmVolume: number; sfxVolume: number }

export interface SaveData {
  v: 1
  played: boolean
  current: number
  best: Record<number, number>
  stars: number
  coins: number
  hints: number
  unlockedDecor: string[]
  equipped: { desk: string; tool: string; asmr: string; fx: string }
  stickyNotes: { date: string; prog: [number, number, number]; claimed: [boolean, boolean, boolean] }
  parcelDate: string
  mystery: number
  settings: Settings
  removeAds: boolean
  /** rewarded ads watched toward a permanent unlock, per item id */
  adProg: Record<string, number>
  /** rewarded "try it" trials: item id -> levels left */
  trial: Record<string, number>
  /** Quà Bí Mật uses today */
  gift: { date: string; used: number }
  tutorial: { drag: boolean; rotate: boolean; clean: boolean }
}
