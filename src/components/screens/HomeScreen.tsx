import { BackgroundScene } from '../BackgroundScene'
import { CoinSvg, StarJar } from '../Icons'
import { ItemSprite } from '../ItemSprite'
import { ResumeBadge, RoundBtn } from '../ui'
import { useDrafts } from '../../services/drafts'
import { LEVELS, MAX_STARS, chapterOf } from '../../data/levels'
import { QUESTS } from '../../data/quests'
import { useSave } from '../../store'
import { todayStr } from '../../services/storage'
import { sound } from '../../audio/soundEngine'

export type HomeModal = 'album' | 'notes' | 'decor' | 'parcel' | 'settings'
interface Props { onPlay: () => void; onOpen: (m: HomeModal) => void }

export function HomeScreen({ onPlay, onOpen }: Props) {
  const { save, update } = useSave()
  const drafts = useDrafts()
  const cur = LEVELS[Math.min(save.current, LEVELS.length) - 1]
  const returning = save.played
  const muted = !save.settings.bgm && !save.settings.sfx
  const notesDot = QUESTS.some((q, i) => save.stickyNotes.prog[i] >= q.target && !save.stickyNotes.claimed[i])
  const parcelDot = save.parcelDate !== todayStr()

  return (
    <div className="fixed inset-0 flex flex-col anim-fade" style={{ animation: 'fadeIn .5s both' }}>
      <BackgroundScene chapter={chapterOf(cur.id) as 1 | 2 | 3} surface={cur.surface} desk={save.equipped.desk} />
      {/* top corners */}
      <div className="relative z-10 flex items-start justify-between px-4 safe-top">
        <div className="flex items-center gap-2">
          <div className="glass flex items-center gap-2 rounded-full pl-2 pr-4 h-[52px]">
            <StarJar ratio={save.stars / MAX_STARS} size={30} />
            <span className="font-black text-[15px] tabular-nums">⭐ {save.stars}/{MAX_STARS}</span>
          </div>
          <div className="glass flex items-center gap-1.5 rounded-full px-3 h-[40px]">
            <CoinSvg size={20} /><span className="font-black text-[15px] tabular-nums">{save.coins}</span>
          </div>
        </div>
        <div className="flex gap-2">
          <RoundBtn icon={muted ? 'mute' : 'sound'} onClick={() => update((s) => ({ ...s, settings: { ...s.settings, bgm: muted, sfx: muted } }))} />
          <RoundBtn icon="gear" onClick={() => onOpen('settings')} />
        </div>
      </div>

      {/* centre */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-center gap-5 px-6">
        <h1 className="font-black text-center leading-tight" style={{ fontSize: 'clamp(30px, 9vw, 42px)', color: '#4A3B32', textShadow: '-2px 3px 0 rgba(255,255,255,.65), 0 8px 18px rgba(92,68,52,.18)' }}>
          Góc Nhỏ<br /><span style={{ color: 'var(--avocado)', WebkitTextStroke: '0px' }}>Ngăn Nắp</span>
        </h1>

        {/* desk preview */}
        <div className="relative card-soft grid place-items-center" style={{ width: 'min(78vw, 300px)', height: 'min(34vh, 190px)', overflow: 'hidden' }}>
          <div className="absolute inset-0" style={{ background: 'linear-gradient(160deg, rgba(255,246,229,.9), rgba(255,255,255,.6))' }} />
          {returning ? (
            <div className="relative flex items-center gap-4 px-4">
              <div className="grid place-items-center rounded-2xl" style={{ width: 96, height: 112, background: '#fff', boxShadow: '-3px 5px 10px var(--shadow)', transform: 'rotate(-4deg)', border: '5px solid #fff', outline: '1px solid rgba(0,0,0,.05)' }}>
                <div className="grid place-items-center w-full h-[76px] rounded-lg" style={{ background: 'linear-gradient(160deg,#E7F4E5,#FBEBD9)' }}><ItemSprite k={cur.cover} c="#6BBF7A" h={56} w={64} /></div>
                <span className="font-black text-[13px] -mt-1">{cur.id}</span>
              </div>
              <div className="flex-1 min-w-0 text-ink">
                <div className="font-black text-[13px] opacity-60 flex items-center gap-2">Màn {cur.id}{drafts[cur.id] && <ResumeBadge />}</div>
                <div className="font-black text-[18px] leading-tight" style={{ color: '#4A3B32' }}>{cur.title}</div>
              </div>
            </div>
          ) : (
            <div className="relative flex items-end gap-1.5 pb-4" style={{ animation: 'floaty 4s ease-in-out infinite' }}>
              <ItemSprite k="notebook" c="#6BBF7A" h={92} /><ItemSprite k="cup" c="#FF9E7D" h={64} /><ItemSprite k="pen" c="#F26B6B" h={82} /><ItemSprite k="lamp" c="#FFD166" h={96} />
            </div>
          )}
        </div>

        <button onClick={() => { sound.unlock(); onPlay() }} className="pill-3d breathe text-[26px] px-14" style={{ height: 68 }}>
          {returning ? 'TIẾP TỤC' : 'CHƠI'}
        </button>

        {/* 4 flanking round buttons */}
        <div className="flex items-center gap-3">
          <RoundBtn icon="album" size={56} onClick={() => onOpen('album')} />
          <RoundBtn icon="note" size={56} badge={notesDot} onClick={() => onOpen('notes')} />
          <span style={{ width: 14 }} />
          <RoundBtn icon="shop" size={56} onClick={() => onOpen('decor')} />
          <RoundBtn icon="parcel" size={56} badge={parcelDot} onClick={() => onOpen('parcel')} />
        </div>
      </div>
      <div className="safe-bottom" />
    </div>
  )
}
