import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { EngineProps, LevelDef, Stage } from '../../types/game'
import { BackgroundScene } from '../BackgroundScene'
import { SlotEngine } from '../engines/SlotEngine'
import { GridEngine } from '../engines/GridEngine'
import { RuleEngine } from '../engines/RuleEngine'
import { CleanEngine } from '../engines/CleanEngine'
import { FinishEngine } from '../engines/FinishEngine'
import { solvedSnapshot, startSnapshot } from '../engines/snapshots'
import { chapterOf } from '../../data/levels'
import { equippedOf, toolSprite } from '../../data/decor'
import { useSave } from '../../store'

const noop = () => {}
function StaticStage({ stage, initial, tool }: { stage: Stage; initial: unknown; tool: string }) {
  const p: EngineProps<never> = {
    stage: stage as never, toLocal: (x, y) => ({ x, y }), scale: 1, onProgress: noop, onDone: noop, onAction: noop,
    tutorial: { drag: true, rotate: true, clean: true }, markTutorial: noop, toolSprite: tool, locked: true, initial,
  }
  switch (stage.type) {
    case 'SLOT': return <SlotEngine {...p} stage={stage} />
    case 'GRID': return <GridEngine {...p} stage={stage} />
    case 'RULE': return <RuleEngine {...p} stage={stage} />
    case 'CLEAN': return <CleanEngine {...p} stage={stage} />
    default: return <FinishEngine {...p} stage={stage} />
  }
}

/** Full-screen, non-interactive Before/After view of the level's first stage. Flips while the button is held. */
export function PeekOverlay({ level }: { level: LevelDef }) {
  const { save } = useSave()
  const stage = level.stages[0]
  const before = useMemo(() => startSnapshot(stage), [stage])
  const after = useMemo(() => solvedSnapshot(stage), [stage])
  const [showAfter, setShowAfter] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(1)
  useEffect(() => { const t = setInterval(() => setShowAfter((v) => !v), 1300); return () => clearInterval(t) }, [])
  useLayoutEffect(() => {
    const el = box.current!
    const fit = () => setScale(Math.max(0.5, Math.min(el.clientWidth / 360, el.clientHeight / 560, 1.55)))
    fit(); const ro = new ResizeObserver(fit); ro.observe(el); return () => ro.disconnect()
  }, [])
  const tool = toolSprite(equippedOf(save, 'tool').id)
  const layer = (on: boolean): React.CSSProperties => ({ position: 'absolute', inset: 0, opacity: on ? 1 : 0, transition: 'opacity .45s' })
  return (
    <div className="fixed inset-0 z-[95] flex flex-col pointer-events-none anim-fade">
      <BackgroundScene chapter={chapterOf(level.id) as 1 | 2 | 3} surface={level.surface} desk={equippedOf(save, 'desk').id} />
      <div className="relative z-10 flex justify-center pt-4 safe-top">
        <span className="glass rounded-full px-5 h-11 grid place-items-center font-black text-[16px]" style={{ color: showAfter ? 'var(--avocado)' : 'var(--peach)' }}>
          {showAfter ? 'Sau ✨' : 'Trước'}
        </span>
      </div>
      <div ref={box} className="relative flex-1 min-h-0 z-10">
        <div style={{ position: 'absolute', left: '50%', top: '50%', width: 360, height: 560, transform: `translate(-50%,-50%) scale(${scale})` }}>
          <div style={layer(!showAfter)}><StaticStage stage={stage} initial={before} tool={tool} /></div>
          <div style={layer(showAfter)}><StaticStage stage={stage} initial={after} tool={tool} /></div>
        </div>
      </div>
      <div className="relative z-10 text-center font-bold text-[13px] pb-5 safe-bottom" style={{ color: '#4A3B32', opacity: 0.8 }}>Thả tay để quay lại</div>
    </div>
  )
}
