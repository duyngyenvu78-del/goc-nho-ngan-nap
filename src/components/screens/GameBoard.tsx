import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { EngineHandle, LevelDef, Stage } from '../../types/game'
import { BackgroundScene } from '../BackgroundScene'
import { Icon, StarSvg } from '../Icons'
import { Modal, RoundBtn, VolumeButton } from '../ui'
import { SlotEngine } from '../engines/SlotEngine'
import { GridEngine } from '../engines/GridEngine'
import { RuleEngine } from '../engines/RuleEngine'
import { CleanEngine } from '../engines/CleanEngine'
import { FinishEngine } from '../engines/FinishEngine'
import { generateGrid } from '../engines/gridGen'
import { chapterOf } from '../../data/levels'
import { equippedOf, toolSprite } from '../../data/decor'
import { FxBurst } from '../FxBurst'
import { snapFx } from '../../services/fx'
import { useSave } from '../../store'
import { sound } from '../../audio/soundEngine'
import { adService } from '../../services/adService'
import { TimeUpModal } from './TimeUpModal'
import { Hourglass } from '../Hourglass'
import { clearDraft, getDraft, saveDraft } from '../../services/drafts'

export interface WinResult { stars: number; coins: number; speedBonus: boolean; usedRewarded: boolean }
interface Props { level: LevelDef; mystery?: boolean; onExit: () => void; onWin: (r: WinResult) => void }

function missionOf(st: Stage): { icon: string; text: string } {
  switch (st.type) {
    case 'CLEAN': return { icon: 'sparkle', text: 'Dùng tay lau sạch mọi vết bẩn nhé!' }
    case 'RULE': return { icon: 'note', text: st.mode === 'groups' ? 'Xếp mỗi món vào đúng nhóm của nó' : 'Xếp đúng thứ tự theo gợi ý bên trái' }
    case 'SLOT': return { icon: 'parcel', text: 'Kéo từng món vào đúng khuôn vừa vặn' }
    case 'GRID': return { icon: 'puzzle', text: 'Xoay và xếp gọn tất cả vào khung' }
    default: return {
      icon: 'check',
      text: ({ zip: 'Kéo khóa kéo để hoàn tất!', lamp: 'Chạm công tắc để hoàn tất!', door: 'Đóng cửa tủ lại nào!', trunk: 'Đóng cốp xe lại nào!' } as Record<string, string>)[st.variant] ?? 'Chạm để hoàn tất!',
    }
  }
}
const stageTotal = (s: Stage) => s.type === 'SLOT' ? s.items.length : s.type === 'GRID' ? generateGrid(s).length : s.type === 'RULE' ? s.items.length : s.type === 'CLEAN' ? (s.mode === 'wipe' ? 4 : s.n ?? 6) : 1

/** Round button + a short Vietnamese caption (and tooltip) so kids know what it does. */
function Labeled({ text, tip, strong, children }: { text: string; tip: string; strong?: boolean; children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-0.5" title={tip}>
      {children}
      <span className="font-black leading-none rounded-full px-1.5 py-[3px]" style={{ fontSize: strong ? 11.5 : 10.5, color: strong ? '#8A6A1E' : 'var(--ink)', background: strong ? '#FFF1C7' : 'transparent' }}>{text}</span>
    </div>
  )
}

export function GameBoard({ level, mystery, onExit, onWin }: Props) {
  const { save, update } = useSave()
  const engineRef = useRef<EngineHandle>(null)
  const playRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(1)
  // ----- per-level draft (mid-progress auto-save) -----
  const draft0 = useRef(mystery ? undefined : getDraft(level.id))
  const [stageIdx, setStageIdx] = useState(() => Math.min(draft0.current?.stageIdx ?? 0, level.stages.length - 1))
  const stageIdxRef = useRef(stageIdx); stageIdxRef.current = stageIdx
  const initialRef = useRef<unknown>(draft0.current && draft0.current.stageIdx < level.stages.length ? draft0.current.engine : undefined)
  const engineSnap = useRef<unknown>(initialRef.current ?? null)
  const dirtyRef = useRef(!!draft0.current)
  const aliveRef = useRef(true)
  const finalRef = useRef(false)
  const [confirmReset, setConfirmReset] = useState(false)
  const [nonce, setNonce] = useState(0)
  const [done, setDone] = useState(0)
  const [lockedUI, setLockedUI] = useState(false)
  const [celebrate, setCelebrate] = useState(false)
  const [busy, setBusy] = useState(false)
  const stats = useRef({ hints: 0, undo: 0, reset: 0, rewarded: false, ...(draft0.current?.stats ?? {}) })
  // ----- kid-friendly countdown (untimed on early levels, Hộp Mù and in relaxed mode) -----
  const timed = !!level.timeLimitSec && !mystery && !save.settings.relaxedMode
  const remRef = useRef(draft0.current?.remainingSec ?? level.timeLimitSec ?? 0)
  const [remain, setRemain] = useState(Math.ceil(remRef.current))
  const [paused, setPaused] = useState(false)
  const [flips, setFlips] = useState(0)
  const flip = useCallback(() => setFlips((f) => f + 1), [])
  const [timeUp, setTimeUp] = useState(() => timed && !!draft0.current && draft0.current.remainingSec === 0)
  const totals = useMemo(() => level.stages.map(stageTotal), [level])
  const sum = totals.reduce((a, b) => a + b, 0)
  const before = totals.slice(0, stageIdx).reduce((a, b) => a + b, 0)
  // accumulated play time: banked ms + the running session (paused while the tab is hidden)
  const clock = useRef({ base: draft0.current?.elapsed ?? 0, since: Date.now() })
  const elapsedMs = () => clock.current.base + (clock.current.since ? Date.now() - clock.current.since : 0)
  const finishedAt = useRef(0)

  const persist = useCallback(() => {
    if (mystery || finalRef.current || !dirtyRef.current) return
    saveDraft(level.id, { v: 1, stageIdx: stageIdxRef.current, engine: engineSnap.current, elapsed: elapsedMs(), remainingSec: remRef.current, stats: { ...stats.current }, ts: Date.now() })
  }, [level.id, mystery]) // eslint-disable-line react-hooks/exhaustive-deps
  const onEngineState = useCallback((snap: unknown) => { engineSnap.current = snap; dirtyRef.current = true; persist() }, [persist])

  useEffect(() => {
    aliveRef.current = true
    const vis = () => {
      const c = clock.current
      if (document.hidden) { if (c.since) { c.base += Date.now() - c.since; c.since = 0 } persist() }
      else if (!c.since) c.since = Date.now()
    }
    document.addEventListener('visibilitychange', vis); window.addEventListener('pagehide', vis)
    return () => {
      document.removeEventListener('visibilitychange', vis); window.removeEventListener('pagehide', vis)
      aliveRef.current = false; persist()
    }
  }, [persist])

  useEffect(() => { adService.newLevelStarted() }, [level.id])

  // measure play area
  useEffect(() => {
    const el = playRef.current!
    const fit = () => setScale(Math.max(0.5, Math.min(el.clientWidth / 360, el.clientHeight / 560, 1.55)))
    fit(); const ro = new ResizeObserver(fit); ro.observe(el); return () => ro.disconnect()
  }, [])

  // countdown: paused while any modal / ad is up, the level is locked, or the tab is hidden
  const pausedRef = useRef(false)
  const finished = useRef(false)
  useEffect(() => {
    if (!timed) return
    let last = performance.now(), n = 0
    const t = setInterval(() => {
      const now = performance.now(), dt = (now - last) / 1000; last = now
      if (pausedRef.current || document.hidden || finished.current) return
      const before = Math.ceil(remRef.current)
      remRef.current = Math.max(0, remRef.current - Math.min(dt, 1))
      const sec = Math.ceil(remRef.current)
      if (sec !== before) {
        setRemain(sec)
        if (sec > 0 && sec <= 15) sound.ui('tick')
        if (sec === 15) flip()
        dirtyRef.current = true; persist() // remainingSec is saved on every change
      }
      if (remRef.current <= 0) { dirtyRef.current = true; persist(); setTimeUp(true); sound.vibrate(20) }
      else if (dirtyRef.current && ++n % 20 === 0) persist()
    }, 250)
    return () => clearInterval(t)
  }, [timed, persist, flip])

  // pause: flip the glass, save exact progress, stop the clock and open the overlay
  const pauseNow = useCallback(() => {
    if (finalRef.current || finished.current) return
    flip(); dirtyRef.current = true; persist(); setPaused(true)
  }, [flip, persist])
  const resume = () => { sound.ui('pop_up'); flip(); lastInput.current = Date.now(); setPaused(false) }
  // idle detection: 45s without pointer / touch input -> auto pause
  const lastInput = useRef(Date.now())
  useEffect(() => {
    const touch = () => { lastInput.current = Date.now() }
    const ev = ['pointerdown', 'pointermove', 'touchstart']
    ev.forEach((e) => window.addEventListener(e, touch, true))
    const vis = () => { lastInput.current = Date.now() }
    document.addEventListener('visibilitychange', vis)
    const id = setInterval(() => {
      if (document.hidden || pausedRef.current || finished.current) return
      if (Date.now() - lastInput.current >= 45_000) pauseNow()
    }, 1000)
    return () => { clearInterval(id); ev.forEach((e) => window.removeEventListener(e, touch, true)); document.removeEventListener('visibilitychange', vis) }
  }, [pauseNow])

  const toLocal = useCallback((cx: number, cy: number) => {
    const r = stageRef.current!.getBoundingClientRect(); const s = r.width / 360
    return { x: (cx - r.left) / s, y: (cy - r.top) / s }
  }, [])

  const onProgress = useCallback((d: number) => setDone(d), [])
  const onAction = useCallback((k: 'move' | 'undo' | 'reset' | 'hint') => { if (k === 'undo') { stats.current.undo++; persist() } if (k === 'reset') stats.current.reset++ }, [persist])
  const markTutorial = useCallback((k: 'drag' | 'rotate' | 'clean') => {
    update((s) => (s.tutorial[k] ? s : { ...s, tutorial: { ...s.tutorial, [k]: true } }))
  }, [update])

  const stage = level.stages[stageIdx]
  /** Ends the level: a normal win, or `skipped` (via rewarded ad) which always counts as 1 star. */
  const finishLevel = useCallback((skipped: boolean) => {
    finalRef.current = true; clearDraft(level.id)
    finished.current = true; finishedAt.current = elapsedMs(); setLockedUI(true); setCelebrate(true)
    sound.ui('win_chime'); sound.vibrate([25, 50, 40])
    setTimeout(() => {
      const st = stats.current
      const pen = st.hints + Math.floor((st.undo + st.reset) / 3)
      const stars = skipped ? 1 : Math.max(1, Math.min(3, 3 - pen))
      const base = mystery ? 60 : 20 + stars * 10 + Math.ceil(level.id / 3) * 2
      onWin({ stars, coins: base, speedBonus: false, usedRewarded: st.rewarded })
    }, 950)
  }, [level, mystery, onWin]) // eslint-disable-line react-hooks/exhaustive-deps
  const onDone = useCallback(() => {
    if (!aliveRef.current || finalRef.current) return // left the level meanwhile: the draft keeps the finished state
    if (stageIdx < level.stages.length - 1) {
      setLockedUI(true); sound.ui('pop_up')
      setTimeout(() => {
        if (!aliveRef.current) return
        stageIdxRef.current = stageIdx + 1; engineSnap.current = null; initialRef.current = undefined; dirtyRef.current = true; persist()
        setStageIdx((i) => i + 1); setDone(0); setLockedUI(false)
      }, 650)
    } else finishLevel(false)
  }, [stageIdx, level, finishLevel, persist])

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
  const skip = async () => {
    if (busy || lockedUI || finalRef.current) return
    setBusy(true)
    let ok = false
    if (save.removeAds) ok = true
    else if (adService.canShowRewarded()) { ok = await adService.showRewarded(); if (ok) stats.current.rewarded = true }
    setBusy(false)
    if (ok && aliveRef.current && !finalRef.current) finishLevel(true)
  }
  const addTime = async (sec: number): Promise<boolean> => {
    if (busy || lockedUI || finalRef.current) return false
    setBusy(true)
    let ok = false
    if (save.removeAds) ok = true
    else if (adService.canShowRewarded()) ok = await adService.showRewarded()
    setBusy(false)
    if (!ok || !aliveRef.current || finalRef.current) return false
    stats.current.rewarded = true
    remRef.current += sec; setRemain(Math.ceil(remRef.current)); setTimeUp(false); flip(); dirtyRef.current = true; persist()
    return true
  }
  const timeUpSkip = async () => {
    if (busy || finalRef.current) return
    setBusy(true)
    let ok = save.removeAds
    if (!ok && adService.canShowRewarded()) ok = await adService.showRewarded()
    setBusy(false)
    if (ok && aliveRef.current && !finalRef.current) { stats.current.rewarded = true; setTimeUp(false); finishLevel(true) }
  }
  const hasProgress = () => dirtyRef.current || stageIdx > 0 || done > 0
  const doReset = () => {
    setConfirmReset(false)
    stats.current.reset++; sound.ui('click_rotate')
    clearDraft(level.id); dirtyRef.current = false; engineSnap.current = null; initialRef.current = undefined
    stageIdxRef.current = 0; clock.current = { base: 0, since: Date.now() }
    remRef.current = level.timeLimitSec ?? 0; setRemain(Math.ceil(remRef.current)); setTimeUp(false); setPaused(false)
    setStageIdx(0); setDone(0); setNonce((n) => n + 1)
  }
  const offline = !adService.canShowRewarded() && save.hints === 0

  const tutorial = { drag: save.tutorial.drag || level.id !== 1 || !!mystery, rotate: save.tutorial.rotate, clean: save.tutorial.clean }
  const common = { toLocal, scale, onProgress, onDone, onAction, tutorial, markTutorial, toolSprite: toolSprite(equippedOf(save, 'tool').id), locked: lockedUI || confirmReset || timeUp || busy || paused, initial: initialRef.current, onState: onEngineState }
  const key = `${level.id}-${stageIdx}-${nonce}`
  const mission = missionOf(stage)
  let engine = null
  if (stage.type === 'SLOT') engine = <SlotEngine key={key} ref={engineRef} stage={stage} {...common} />
  else if (stage.type === 'GRID') engine = <GridEngine key={key} ref={engineRef} stage={stage} {...common} />
  else if (stage.type === 'RULE') engine = <RuleEngine key={key} ref={engineRef} stage={stage} {...common} />
  else if (stage.type === 'CLEAN') engine = <CleanEngine key={key} ref={engineRef} stage={stage} {...common} />
  else engine = <FinishEngine key={key} ref={engineRef} stage={stage} {...common} />

  pausedRef.current = confirmReset || busy || timeUp || lockedUI || paused
  const mm = String(Math.floor(remain / 60)).padStart(2, '0'), ss = String(remain % 60).padStart(2, '0')
  const warn = timed && remain > 0 && remain <= 15
  // "Hiệu ứng xếp đúng": burst of the equipped effect wherever the last piece snapped
  const fxId = equippedOf(save, 'fx').fxId ?? 'star'
  const [bursts, setBursts] = useState<{ id: number; x: number; y: number }[]>([])
  const lastPtr = useRef({ x: 0, y: 0, t: 0, touch: false })
  const fxState = useRef({ fxId, scale })
  fxState.current = { fxId, scale }
  useEffect(() => {
    const rec = (e: PointerEvent) => { lastPtr.current = { x: e.clientX, y: e.clientY, t: performance.now(), touch: e.pointerType !== 'mouse' } }
    window.addEventListener('pointermove', rec, true); window.addEventListener('pointerdown', rec, true); window.addEventListener('pointerup', rec, true)
    let n = 0
    const off = snapFx.on(() => {
      if (!stageRef.current) return
      const p = lastPtr.current
      let x = 180, y = 280
      if (performance.now() - p.t < 1200) {
        const l = toLocal(p.x, p.y); const ly = l.y - (p.touch ? 40 / fxState.current.scale : 0)
        if (l.x >= 0 && l.x <= 360 && ly >= 0 && ly <= 560) { x = l.x; y = ly }
      }
      const id = ++n
      setBursts((b) => [...b.slice(-5), { id, x, y }])
      setTimeout(() => { if (aliveRef.current) setBursts((b) => b.filter((q) => q.id !== id)) }, 1500)
    })
    return () => { off(); window.removeEventListener('pointermove', rec, true); window.removeEventListener('pointerdown', rec, true); window.removeEventListener('pointerup', rec, true) }
  }, [toLocal])
  const burst = useMemo(() => Array.from({ length: 22 }, (_, i) => ({ x: 20 + ((i * 53) % 320), y: 60 + ((i * 97) % 420), dx: ((i % 5) - 2) * 26, dy: -40 - (i % 4) * 22, d: (i % 6) * 0.06 })), [])

  return (
    <div className="fixed inset-0 flex flex-col touch-none-all anim-fade" style={{ animation: 'zoomIn .45s ease-out both' }}>
      <BackgroundScene chapter={mystery ? 3 : chapterOf(level.id)} surface={level.surface} desk={equippedOf(save, 'desk').id} />
      {/* top bar */}
      <div className="relative z-20 flex items-center gap-2 px-3 safe-top">
        <RoundBtn icon="home" onClick={onExit} size={44} />
        <div className="glass flex-1 min-w-0 flex items-center justify-center rounded-full px-3 h-11">
          <span className="whitespace-nowrap font-black text-[14px] tabular-nums">
            {mystery ? 'Hộp Mù' : `Màn ${level.id}`} <span className="opacity-50">•</span> <span style={{ color: 'var(--avocado)' }}>{Math.min(sum, before + done)}/{sum}</span>
          </span>
        </div>
        {timed && (
          <div className="flex items-center gap-1">
            <div className="glass rounded-full h-11 flex items-center gap-1 pl-2 pr-1.5 font-black text-[14px] tabular-nums" aria-label="timer"
              style={{ color: 'var(--ink)', background: warn ? 'rgba(255,214,140,.85)' : undefined, animation: warn ? 'amberPulse 1s ease-in-out infinite' : undefined, transition: 'background .4s' }}>
              <button aria-label="Tạm dừng" title="Chạm để tạm dừng" onClick={() => { sound.ui('pop_up'); pauseNow() }} disabled={lockedUI || timeUp || busy} className="grid place-items-center" style={{ width: 28, height: 36 }}>
                <Hourglass ratio={(timeUp ? 0 : remain) / (level.timeLimitSec || 1)} flips={flips} size={22} running={!paused && !timeUp && !busy} warn={warn} />
              </button>
              <span className="min-w-[44px] text-center">{mm}:{ss}</span>
              <button aria-label="+30s" title="Xem quảng cáo để thêm 30 giây" disabled={busy || lockedUI || timeUp || (!save.removeAds && !adService.canShowRewarded())}
              onClick={() => { sound.ui('pop_up'); void addTime(30) }}
              className="rounded-full font-black text-[11px] text-white px-2 h-7 flex items-center gap-0.5 disabled:opacity-40" style={{ background: 'var(--avocado)' }}>
              +30s{!save.removeAds && <Icon n="ad" size={11} style={{ color: '#fff' }} />}
              </button>
            </div>
          </div>
        )}
        <VolumeButton size={44} />
      </div>
      {/* mission banner */}
      <div className="relative z-20 px-3 pt-2">
        <div className="glass mx-auto flex items-center gap-3 rounded-3xl px-3 py-2 w-full" role="status" aria-live="polite">
          <span className="grid place-items-center shrink-0 rounded-full" style={{ width: 36, height: 36, background: 'var(--avocado)', color: '#fff' }}>
            <Icon n={mission.icon} size={22} style={{ color: '#fff' }} />
          </span>
          <div className="min-w-0 flex-1 leading-tight">
            <div className="font-black text-[15px] break-words">{mystery ? 'Hộp Mù' : level.title}</div>
            <div className="font-bold text-[13px] opacity-80 break-words">{mission.text}</div>
          </div>
        </div>
      </div>
      {/* playfield */}
      <div ref={playRef} className="relative flex-1 min-h-0 z-10">
        <div ref={stageRef} className={celebrate ? 'celebrate' : ''} style={{ position: 'absolute', left: '50%', top: '50%', width: 360, height: 560, transform: `translate(-50%,-50%) scale(${scale})`, touchAction: 'none' }}>
          <div className="absolute inset-0 anim-fade" key={key + 'w'}>{engine}</div>
          {bursts.map((b) => <FxBurst key={b.id} fx={fxId} x={b.x} y={b.y} />)}
          {celebrate && burst.map((b, i) => (
            <span key={i} className="absolute pointer-events-none z-50" style={{ left: b.x, top: b.y, ['--dx' as string]: `${b.dx}px`, ['--dy' as string]: `${b.dy}px`, animation: `starburst .9s ${b.d}s ease-out both` }}>
              <StarSvg size={20 + (i % 3) * 6} />
            </span>
          ))}
        </div>
      </div>
      {/* toolbar */}
      <div className="relative z-20 flex items-start justify-center gap-4 pt-1 safe-bottom">
        <Labeled text="Lùi bước" tip="Hoàn tác nước vừa đi"><RoundBtn icon="undo" size={50} onClick={() => { onAction('undo'); engineRef.current?.undo() }} /></Labeled>
        <Labeled text="Chơi lại" tip="Xếp lại từ đầu"><RoundBtn icon="reset" size={50} onClick={() => { if (hasProgress()) setConfirmReset(true); else doReset() }} /></Labeled>
        <Labeled text="Gợi ý" tip="Đèn gợi ý: chỉ chỗ đặt đúng" strong>
          <RoundBtn size={60} dim={offline || busy} onClick={hint} className="breathe" label="Gợi ý">
            <Icon n="bulb" size={30} style={{ color: '#E8A21A' }} />
            <span className="absolute -top-1 -right-1 grid place-items-center rounded-full text-white font-black"
              style={{ minWidth: 22, height: 22, fontSize: 11, background: save.hints > 0 || save.removeAds ? 'var(--avocado)' : 'var(--peach)', border: '2px solid var(--card)' }}>
              {save.hints > 0 ? save.hints : save.removeAds ? '∞' : <Icon n="ad" size={14} style={{ color: '#fff' }} />}
            </span>
          </RoundBtn>
        </Labeled>
        <Labeled text="Qua màn" tip="Xem quảng cáo để qua màn này (được 1 sao)">
          <RoundBtn size={50} dim={busy || lockedUI || (!save.removeAds && !adService.canShowRewarded())} onClick={skip} label="Qua màn">
            <Icon n="skip" size={24} />
            {!save.removeAds && <span className="absolute -top-1 -right-1 grid place-items-center rounded-full text-white" style={{ width: 20, height: 20, background: 'var(--peach)', border: '2px solid var(--card)' }}><Icon n="ad" size={12} style={{ color: '#fff' }} /></span>}
          </RoundBtn>
        </Labeled>
      </div>
      {timeUp && !celebrate && (
        <TimeUpModal busy={busy} adsOk={save.removeAds || adService.canShowRewarded()} onContinue={() => void addTime(45)} onSkip={() => void timeUpSkip()} onReplay={doReset} onHome={onExit} />
      )}
      {paused && !timeUp && !celebrate && !confirmReset && (
        <Modal noClose>
          <div className="flex flex-col items-center gap-3 pt-1 text-center">
            <div style={{ animation: 'floaty 3s ease-in-out infinite' }}><Hourglass ratio={timed ? remain / (level.timeLimitSec || 1) : 1} flips={flips} size={40} running={false} /></div>
            <div className="font-black text-[22px] leading-tight">Tạm dừng</div>
            <div className="font-bold text-[13px] opacity-70">Bài của bé đã được lưu, cứ thong thả nhé.</div>
            <div className="flex flex-col gap-2.5 w-full mt-1">
              <button onClick={resume} className="pill-3d text-[18px] w-full" style={{ height: 56 }}>TIẾP TỤC</button>
              <button onClick={() => { sound.ui('click_rotate'); if (hasProgress()) setConfirmReset(true); else doReset() }} className="pill-3d peach text-[15px] w-full" style={{ height: 46 }}>CHƠI LẠI</button>
              <button onClick={() => { sound.ui('pop_up'); onExit() }} className="w-full rounded-full font-black text-[15px] flex items-center justify-center gap-2" style={{ height: 46, background: 'var(--slot)', color: 'var(--ink)' }}><Icon n="home" size={18} />TRANG CHỦ</button>
            </div>
          </div>
        </Modal>
      )}
      {confirmReset && (
        <Modal onClose={() => setConfirmReset(false)}>
          <div className="flex flex-col items-center gap-4 pt-2 text-center">
            <Icon n="reset" size={34} />
            <div className="font-black text-[19px] leading-tight">Chơi lại màn này từ đầu?</div>
            <div className="font-bold text-[14px] opacity-70">Toàn bộ tiến độ đang dở của màn này sẽ bị xóa.</div>
            <div className="flex flex-col gap-2.5 w-full">
              <button onClick={() => { sound.ui('pop_up'); setConfirmReset(false) }} className="pill-3d text-[17px] w-full" style={{ height: 52 }}>Giữ lại, chơi tiếp</button>
              <button onClick={doReset} className="pill-3d peach text-[15px] w-full" style={{ height: 46 }}>Xóa & chơi lại</button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
