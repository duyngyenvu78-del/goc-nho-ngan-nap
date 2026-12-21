import type { GridStage } from '../../types/game'
import { mulberry32 } from '../../rng'

export type Cell = [number, number]
export interface GPiece { id: number; base: Cell[]; solR: number; solC: number; sprite: string; color: string; rot0: number }

const SHAPES: { cells: Cell[]; w: number }[] = [
  { cells: [[0, 0], [0, 1], [1, 0], [1, 1]], w: 3 }, // 2x2
  { cells: [[0, 0], [0, 1], [0, 2]], w: 3 }, // 1x3
  { cells: [[0, 0], [1, 0], [1, 1]], w: 3 }, // L3
  { cells: [[0, 0], [0, 1], [0, 2], [1, 1]], w: 2 }, // T
  { cells: [[0, 0], [1, 0], [2, 0], [2, 1]], w: 2 }, // L
  { cells: [[0, 1], [0, 2], [1, 0], [1, 1]], w: 1 }, // S
  { cells: [[0, 0], [0, 1]], w: 4 }, // 1x2
  { cells: [[0, 0], [0, 1], [0, 2], [0, 3]], w: 1 }, // 1x4
  { cells: [[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [1, 2]], w: 1 }, // 2x3
  { cells: [[0, 0]], w: 1 }, // 1x1 (rare)
]

export function normalize(cells: Cell[]): Cell[] {
  const mr = Math.min(...cells.map((c) => c[0])), mc = Math.min(...cells.map((c) => c[1]))
  return cells.map(([r, c]) => [r - mr, c - mc] as Cell).sort((a, b) => a[0] - b[0] || a[1] - b[1])
}
export function rotateCells(cells: Cell[], times: number): Cell[] {
  let cur = cells
  for (let t = 0; t < ((times % 4) + 4) % 4; t++) {
    const h = Math.max(...cur.map((c) => c[0])) + 1
    cur = normalize(cur.map(([r, c]) => [c, h - 1 - r] as Cell))
  }
  return cur
}
export function bounds(cells: Cell[]) {
  return { h: Math.max(...cells.map((c) => c[0])) + 1, w: Math.max(...cells.map((c) => c[1])) + 1 }
}

const cache = new WeakMap<GridStage, GPiece[]>()
export function generateGrid(stage: GridStage): GPiece[] {
  const hit = cache.get(stage); if (hit) return hit
  const rnd = mulberry32(stage.seed)
  const { rows, cols } = stage
  const occ = Array.from({ length: rows }, () => Array<boolean>(cols).fill(false))
  const target = Math.floor(rows * cols * stage.fill)
  let filled = 0
  const pieces: GPiece[] = []
  const bag = SHAPES.flatMap((s) => Array<typeof s>(s.w).fill(s))
  for (let r = 0; r < rows && filled < target; r++) {
    for (let c = 0; c < cols && filled < target; c++) {
      if (occ[r][c]) continue
      let placed: Cell[] | null = null
      const tries = bag.map((s) => ({ s, k: rnd() })).sort((a, b) => a.k - b.k).map((x) => x.s)
      // prefer non-1x1 first
      tries.sort((a, b) => (b.cells.length > 1 ? 1 : 0) - (a.cells.length > 1 ? 1 : 0))
      outer: for (const s of tries) {
        const rotOrder = [0, 1, 2, 3].sort(() => rnd() - 0.5)
        for (const rt of rotOrder) {
          const cells = rotateCells(s.cells, rt)
          const [ar, ac] = cells[0] // anchor: first cell row-major
          const abs = cells.map(([cr, cc]) => [r + cr - ar, c + cc - ac] as Cell)
          if (abs.every(([rr, cc]) => rr >= 0 && rr < rows && cc >= 0 && cc < cols && !occ[rr][cc])) { placed = abs; break outer }
        }
      }
      if (!placed) continue
      placed.forEach(([rr, cc]) => { occ[rr][cc] = true })
      filled += placed.length
      const mr = Math.min(...placed.map((p) => p[0])), mc = Math.min(...placed.map((p) => p[1]))
      const id = pieces.length
      pieces.push({
        id, base: normalize(placed), solR: mr, solC: mc,
        sprite: stage.sprites[Math.floor(rnd() * stage.sprites.length)],
        color: stage.palette[(id + Math.floor(rnd() * 3)) % stage.palette.length],
        rot0: Math.floor(rnd() * 4),
      })
    }
  }
  // make sure no piece is initially in its solved orientation when it is asymmetric
  cache.set(stage, pieces)
  return pieces
}
