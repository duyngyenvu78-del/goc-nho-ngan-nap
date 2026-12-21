import { useCallback, useEffect, useState } from 'react'
import type { LevelDef } from './types/game'
import { LEVELS, MYSTERY_LEVEL, TOTAL_LEVELS, chapterOf } from './data/levels'
import { DECOR, equippedOf } from './data/decor'
import { SaveProvider, useSave } from './store'
import { sound } from './audio/soundEngine'
import { adService } from './services/adService'
import { AdOverlay } from './components/AdOverlay'
import { SplashScreen } from './components/screens/SplashScreen'
import { HomeScreen, type HomeModal } from './components/screens/HomeScreen'
import { GameBoard, type WinResult } from './components/screens/GameBoard'
import { VictoryModal } from './components/screens/VictoryModal'
import { PolaroidAlbum } from './components/screens/PolaroidAlbum'
import { DecorCorner } from './components/screens/DecorCorner'
import { ParcelModal } from './components/screens/ParcelModal'
import { StickyNotesModal } from './components/screens/StickyNotesModal'
import { SettingsModal } from './components/screens/SettingsModal'

interface GameState { level: LevelDef; mystery: boolean; after: number; run: number }
interface Victory extends WinResult { level: LevelDef; mystery: boolean; after: number }

function Inner() {
  const { save, update } = useSave()
  const [screen, setScreen] = useState<'splash' | 'home' | 'game'>('splash')
  const [modal, setModal] = useState<HomeModal | null>(null)
  const [game, setGame] = useState<GameState | null>(null)
  const [victory, setVictory] = useState<Victory | null>(null)

  useEffect(() => { sound.setSettings(save.settings); adService.setRemoveAds(save.removeAds) }, [save.settings, save.removeAds])
  const asmrId = equippedOf(save, 'asmr').asmrId ?? null
  useEffect(() => { sound.setAmbience(asmrId) }, [asmrId])
  useEffect(() => {
    const unlock = () => { sound.unlock(); window.removeEventListener('pointerdown', unlock) }
    window.addEventListener('pointerdown', unlock); return () => window.removeEventListener('pointerdown', unlock)
  }, [])

  const startLevel = useCallback((id: number, mystery = false, after = id) => {
    sound.unlock()
    setModal(null); setVictory(null)
    setGame((g) => ({ level: mystery ? MYSTERY_LEVEL : LEVELS[id - 1], mystery, after, run: (g?.run ?? 0) + 1 }))
    update((s) => (s.played ? s : { ...s, played: true }))
    setScreen('game')
  }, [update])

  const onWin = useCallback((r: WinResult) => {
    if (!game) return
    const { level, mystery, after } = game
    update((s) => {
      const ns = { ...s, coins: s.coins + r.coins }
      const q = { ...s.stickyNotes, prog: [...s.stickyNotes.prog] as [number, number, number] }
      q.prog[2] += r.coins
      if (mystery) ns.mystery = s.mystery + 1
      else {
        ns.best = { ...s.best, [level.id]: Math.max(s.best[level.id] ?? 0, r.stars) }
        ns.current = Math.min(TOTAL_LEVELS, Math.max(s.current, level.id + 1))
        q.prog[0] += 1; if (r.stars === 3) q.prog[1] += 1
      }
      ns.stickyNotes = q
      // rewarded "try it" trials burn one level each (tools only on cleaning levels); an expired trial drops back to the free default
      const isClean = level.tags.includes('CLEAN')
      const trial = { ...s.trial }
      for (const id of Object.keys(trial)) {
        const d = DECOR.find((x) => x.id === id)
        if (!d || trial[id] <= 0) continue
        if (d.kind === 'tool' && (mystery || !isClean)) continue
        if (d.kind === 'desk' && (mystery || chapterOf(level.id) !== 1)) continue
        trial[id]--
      }
      ns.trial = trial
      return ns
    })
    setVictory({ ...r, level, mystery, after })
  }, [game, update])

  const next = async () => {
    if (!victory) return
    if (!victory.mystery) await adService.maybeShowInterstitial(victory.level.id)
    const id = victory.mystery ? victory.after : victory.level.id + 1
    if (id > TOTAL_LEVELS) { setVictory(null); setScreen('home'); return }
    startLevel(id)
  }

  return (
    <>
      {screen === 'home' && (
        <>
          <HomeScreen onPlay={() => startLevel(Math.min(save.current, TOTAL_LEVELS))} onOpen={setModal} />
          {modal === 'album' && <PolaroidAlbum onClose={() => setModal(null)} onPick={(id) => startLevel(id)} />}
          {modal === 'notes' && <StickyNotesModal onClose={() => setModal(null)} />}
          {modal === 'decor' && <DecorCorner onClose={() => setModal(null)} />}
          {modal === 'parcel' && <ParcelModal onClose={() => setModal(null)} />}
          {modal === 'settings' && <SettingsModal onClose={() => setModal(null)} />}
        </>
      )}
      {screen === 'game' && game && <GameBoard key={game.run} level={game.level} mystery={game.mystery} onExit={() => { setScreen('home'); setVictory(null) }} onWin={onWin} />}
      {screen === 'game' && victory && (
        <VictoryModal
          result={victory} level={victory.level} mystery={victory.mystery} isLast={victory.level.id >= TOTAL_LEVELS}
          canMystery={!victory.mystery && victory.level.id % 5 === 0 && save.mystery < victory.level.id / 5}
          onX2={() => update((s) => ({ ...s, coins: s.coins + victory.coins }))}
          onNext={next} onHome={() => { setVictory(null); setScreen('home') }}
          onReplay={() => startLevel(victory.level.id)}
          onMystery={() => startLevel(0, true, victory.level.id + 1)}
        />
      )}
      {screen === 'splash' && <SplashScreen onDone={() => setScreen('home')} />}
      <AdOverlay />
    </>
  )
}

export default function App() {
  return <SaveProvider><Inner /></SaveProvider>
}
