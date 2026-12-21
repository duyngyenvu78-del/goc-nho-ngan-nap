/** Tiny event bus: the sound engine announces every "item snapped into place"; GameBoard renders the equipped burst. */
type L = () => void
const ls = new Set<L>()
export const snapFx = {
  on(l: L) { ls.add(l); return () => { ls.delete(l) } },
  emit() { ls.forEach((l) => l()) },
}
