import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { EngineHandle, LevelDef, Stage } from '../../types/game'
import { BackgroundScene } from '../BackgroundScene'
import { Icon, StarSvg } from '../Icons'
import { RoundBtn } from '../ui'
import { SlotEngine } from '../engines/SlotEngine'
import { GridEngine } from '../engines/GridEngine'
import { RuleEngine } from '../engines/RuleEngine'
import { CleanEngine } from '../engines/CleanEngine'
import { FinishEngine } from '../engines/FinishEngine'
import { generateGrid } from '../engines/gridGen'
import { chapterOf } from '../../data/levels'
import { toolSprite } from '../../data/decor'
import { useSave } from '../../store'
import { sound } from '../../audio/soundEngine'
import { adService } from '../../services/adService'

export interface WinResult { stars: number; coins: number; speedBonus: boolean; usedRewarded: boolean }
interface Props { level: LevelDef; mystery?: boolean; onExit: () => void; onWin: (r: WinResult) => void }

const stageTotal = (s: Stage) => s.type === 'SLOT' ? s.items.length : s.type === 'GRID' ? generateGrid(s).length : s.type === 'RULE' ? s.items.length : s.type === 'CLEAN' ? (s.mode === 'wipe' ? 4 : s.n ?? 6) : 1

export function GameBoard({ level, mystery, onExit, onWin }: Props) {
  const { save, update } = useSave()
  const engineRef = useRef<EngineHandle>(null)
  const playRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(1)
  const [stageIdx, setStageIdx] = useState(0)
  const [nonce, setNonce] = useState(0)
  const [done, setDone] = useState(0)
  const [lockedUI, setLockedUI] = useState(false)
  const [celebrate, setCelebrate] = useState(false)
  const [busy, setBusy] = useState(false)
  const stats = useRef({ hints: 0, undo: 0, reset: 0, rewarded: false })
  const [time, setTime] = useState(0)
  const speed = save.settings.speed && save.current >= 6 && !mystery
  const totals = useMemo(() => level.stages.map(stageTotal), [level])
  const sum = totals.reduce((a, b) => a + b, 0)
  const before = totals.slice(0, stageIdx).reduce((a, b) => a + b, 0)
  const limit = 40 + sum * 7
  const startedAt = useRef(Date.now())
  const finishedAt = useRef(0)

  useEffect(() => { adService.newLevelStarted() }, [level.id])

  // measure play area
  useEffect(() => {
    const el = playRef.current!
    const fit = () => setScale(Math.max(0.5, Math.min(el.clientWidth / 360, el.clientHeight / 560, 1.55)))
    fit(); const ro = new ResizeObserver(fit); ro.observe(el); return () => ro.disconnect()
  }, [])

  // speed timer
  useEffect(() => {
    if (!speed) return
    const t = setInterval(() => { if (!finishedAt.current) setTime(Math.floor((Date.now() - startedAt.current) / 1000)) }, 500)
    return () => clearInterval(t)
  }, [speed])

  const toLocal = useCallback((cx: number, cy: number) => {
    const r = stageRef.current!.getBoundingClientRect(); const s = r.width / 360
    return { x: (cx - r.left) / s, y: (cy - r.top) / s }
  }, [])

  const onProgress = useCallback((d: number) => setDone(d), [])
  const onAction = useCallback((k: 'move' | 'undo' | 'reset' | 'hint') => { if (k === 'undo') stats.current.undo++; if (k === 'reset') stats.current.reset++ }, [])
  const markTutorial = useCallback((k: 'drag' | 'rotate' | 'clean') => {
    update((s) => (s.tutorial[k] ? s : { ...s, tutorial: { ...s.tutorial, [k]: true } }))
  }, [update])

  const stage = level.stages[stageIdx]
  const onDone = useCallback(() => {
    if (stageIdx < level.stages.length - 1) {
      setLockedUI(true); sound.ui('pop_up')
      setTimeout(() => { setStageIdx((i) => i + 1); setDone(0); setLockedUI(false) }, 650)
    } else {
      finishedAt.current = Date.now(); setLockedUI(true); setCelebrate(true)
      sound.ui('win_chime'); sound.vibrate([25, 50, 40])
      setTimeout(() => {
        const st = stats.current
        const pen = st.hints + Math.floor((st.undo + st.reset) / 3)
        const stars = Math.max(1, Math.min(3, 3 - pen))
        const secs = (finishedAt.current - startedAt.current) / 1000
        const speedBonus = speed && secs <= limit
        const base = mystery ? 60 : 20 + stars * 10 + Math.ceil(level.id / 3) * 2
        onWin({ stars, coins: speedBonus ? base * 2 : base, speedBonus, usedRewarded: st.rewarded })
      }, 950)
    }
  }, [stageIdx, level, speed, limit, mystery, onWin])

  const hint = async () => {
    if (busy || lockedUI) return
    setBusy(true)
    let ok = false
    if (save.hints > 0) { update((s) => ({ ...s, hints: s.hints - 1 })); ok = true }
    else if (save.removeAds) ok = true
    else if (adService.canShowRewarded()) { ok = await adService.showRewarded(); if (ok) stats.current.rewarded = true }
    setBusy(false)
    if (ok) { stats.current.hints++; engineRef.current?.hint() }
  }
  const offline = !adService.canShowRewarded() && save.hints === 0

  const tutorial = { drag: save.tutorial.drag || level.id !== 1 || !!mystery, rotate: save.tutorial.rotate, clean: save.tutorial.clean }
  const common = { toLocal, scale, onProgress, onDone, onAction, tutorial, markTutorial, toolSprite: toolSprite(save.equipped.tool), locked: lockedUI }
  const key = `${level.id}-${stageIdx}-${nonce}`
  let engine = null
  if (stage.type === 'SLOT') engine = <SlotEngine key={key} ref={engineRef} stage={stage} {...common} />
  else if (stage.type === 'GRID') engine = <GridEngine key={key} ref={engineRef} stage={stage} {...common} />
  else if (stage.type === 'RULE') engine = <RuleEngine key={key} ref={engineRef} stage={stage} {...common} />
  else if (stage.type === 'CLEAN') engine = <CleanEngine key={key} ref={engineRef} stage={stage} {...common} />
  else engine = <FinishEngine key={key} ref={engineRef} stage={stage} {...common} />

  const left = Math.max(0, limit - time)
  const mm = String(Math.floor(left / 60)).padStart(2, '0'), ss = String(left % 60).padStart(2, '0')
  const burst = useMemo(() => Array.from({ length: 22 }, (_, i) => ({ x: 20 + ((i * 53) % 320), y: 60 + ((i * 97) % 420), dx: ((i % 5) - 2) * 26, dy: -40 - (i % 4) * 22, d: (i % 6) * 0.06 })), [])

  return (
    <div className="fixed inset-0 flex flex-col touch-none-all anim-fade" style={{ animation: 'zoomIn .45s ease-out both' }}>
      <BackgroundScene chapter={mystery ? 3 : chapterOf(level.id)} surface={level.surface} desk={save.equipped.desk} />
      {/* top bar */}
      <div className="relative z-20 flex items-center gap-2 px-3 safe-top">
        <RoundBtn icon="home" onClick={onExit} size={44} />
        <div className="glass flex-1 min-w-0 flex items-center justify-between rounded-full px-4 h-11">
          <span className="truncate font-black text-[14px]">{mystery ? 'Hộp Mù' : `Màn ${level.id} • ${level.title}`}</span>
          <span className="font-black text-[14px] tabular-nums ml-2" style={{ color: 'var(--avocado)' }}>{Math.min(sum, before + done)}/{sum}</span>
        </div>
        {save.current >= 6 && !mystery && (
          <button aria-label="speed" onClick={() => { sound.ui('click_rotate'); update((s) => ({ ...s, settings: { ...s.settings, speed: !s.settings.speed } })) }}
            className="glass round-btn rounded-full h-11 grid place-items-center px-3 gap-0.5" style={{ color: speed ? '#fff' : 'var(--ink)', background: speed ? 'var(--peach)' : undefined, minWidth: 44 }}>
            <span className="flex items-center gap-1 font-black text-[12px] tabular-nums"><Icon n="timer" size={17} />{speed ? `${mm}:${ss}` : 'x2'}</span>
          </button>
        )}
      </div>
      {/* playfield */}
      <div ref={playRef} className="relative flex-1 min-h-0 z-10">
        <div ref={stageRef} className={celebrate ? 'celebrate' : ''} style={{ position: 'absolute', left: '50%', top: '50%', width: 360, height: 560, transform: `translate(-50%,-50%) scale(${scale})`, touchAction: 'none' }}>
          <div className="absolute inset-0 anim-fade" key={key + 'w'}>{engine}</div>
          {celebrate && burst.map((b, i) => (
            <span key={i} className="absolute pointer-events-none z-50" style={{ left: b.x, top: b.y, ['--dx' as string]: `${b.dx}px`, ['--dy' as string]: `${b.dy}px`, animation: `starburst .9s ${b.d}s ease-out both` }}>
              <StarSvg size={20 + (i % 3) * 6} />
            </span>
          ))}
        </div>
      </div>
      {/* toolbar */}
      <div className="relative z-20 flex items-center justify-center gap-5 pt-1 safe-bottom">
        <RoundBtn icon="undo" size={54} onClick={() => { onAction('undo'); engineRef.current?.undo() }} />
        <RoundBtn icon="reset" size={54} onClick={() => { onAction('reset'); sound.ui('click_rotate'); engineRef.current?.reset() }} />
        <RoundBtn size={62} dim={offline || busy} onClick={hint} className="breathe" label="hint">
          <Icon n="bulb" size={30} style={{ color: '#E8A21A' }} />
          <span className="absolute -top-1 -right-1 grid place-items-center rounded-full text-white font-black"
            style={{ minWidth: 22, height: 22, fontSize: 11, background: save.hints > 0 || save.removeAds ? 'var(--avocado)' : 'var(--peach)', border: '2px solid var(--card)' }}>
            {save.hints > 0 ? save.hints : save.removeAds ? '∞' : <Icon n="ad" size={14} style={{ color: '#fff' }} />}
          </span>
        </RoundBtn>
      </div>
    </div>
  )
}
