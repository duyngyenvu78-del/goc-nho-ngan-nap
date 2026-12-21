import { useSyncExternalStore } from 'react'

/** Per-level mid-progress drafts, stored as a map keyed by levelId (`levelDrafts[levelId]`). */
const KEY = 'goc-nho-ngan-nap/levelDrafts'

export interface DraftStats { hints: number; undo: number; reset: number; rewarded: boolean }
export interface Draft {
  v: 1
  stageIdx: number
  /** engine snapshot of the current stage (placed items, grid, stain strokes, undo stack …) */
  engine: unknown | null
  /** elapsed play time in ms (speed-mode timer) */
  elapsed: number
  /** countdown seconds left (timed levels) */
  remainingSec?: number
  stats: DraftStats
  ts: number
}

function load(): Record<number, Draft> {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return {}
    const m = JSON.parse(raw) as Record<string, Draft>
    const out: Record<number, Draft> = {}
    for (const [k, d] of Object.entries(m)) {
      if (d && d.v === 1 && Number.isInteger(d.stageIdx) && d.stageIdx >= 0 && d.stats) out[Number(k)] = d
    }
    return out
  } catch { return {} }
}

let cache: Record<number, Draft> = load()
const subs = new Set<() => void>()

function commit(next: Record<number, Draft>) {
  cache = next
  try { localStorage.setItem(KEY, JSON.stringify(next)) } catch { /* quota */ }
  subs.forEach((f) => f())
}

export const getDraft = (id: number): Draft | undefined => cache[id]
export const saveDraft = (id: number, d: Draft) => commit({ ...cache, [id]: d })
export function clearDraft(id: number) {
  if (!(id in cache)) return
  const { [id]: _drop, ...rest } = cache; void _drop
  commit(rest)
}
export function clearAllDrafts() { commit({}) }

const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f) } }
/** Reactive view of all drafts (used for the "Đang dở" badges). */
export const useDrafts = () => useSyncExternalStore(subscribe, () => cache)
