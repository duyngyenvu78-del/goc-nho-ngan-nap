import type { Stage } from '../../types/game'
import { generateGrid } from './gridGen'

const PEEK_SEED = 4242

/** Engine snapshot of a stage in its messy starting ("before") state; only the wipe mess needs a fixed seed so both views match. */
export const startSnapshot = (stage: Stage): unknown => (stage.type === 'CLEAN' && stage.mode === 'wipe' ? { seed: PEEK_SEED, strokes: [], baked: 0 } : undefined)

/** Engine snapshot of a stage in its fully solved ("after") state — used by the Before/After peek. */
export function solvedSnapshot(stage: Stage): unknown {
  switch (stage.type) {
    case 'SLOT': return { placed: stage.items.map((_, i) => i), hist: [] }
    case 'GRID': return { ps: generateGrid(stage).map((p) => ({ pos: { r: p.solR, c: p.solC }, rot: 0 })), hist: [] }
    case 'RULE': {
      const n = stage.items.length
      const order = [...stage.items.keys()]
      if (stage.mode === 'order') return { arr: order.sort((a, b) => (stage.items[a].v ?? 0) - (stage.items[b].v ?? 0)), hist: [] }
      // groups: lay items out by group order, so every item sits on its own shelf
      const rows = stage.groups!.map((g) => order.filter((i) => stage.items[i].cat === g.cat))
      const arr = rows.flat(); return arr.length === n ? { arr, hist: [] } : undefined
    }
    case 'CLEAN': return stage.mode === 'wipe'
      ? { seed: PEEK_SEED, strokes: [{ k: 'c', p: [180, 215, 600] }], baked: 0 }
      : { gone: Array(stage.n ?? 6).fill(true), hist: [] }
    case 'FINISH': return { p: 1, finished: true }
  }
}
