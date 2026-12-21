import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import type { SaveData } from './types/game'
import { clearSave, defaultSave, loadSave, todayStr, writeSave } from './services/storage'
import { MAX_STARS } from './data/levels'
import { clearAllDrafts } from './services/drafts'

interface Ctx { save: SaveData; update: (fn: (s: SaveData) => SaveData) => void; reset: () => void }
const C = createContext<Ctx>(null as unknown as Ctx)
export const useSave = () => useContext(C)

export function SaveProvider({ children }: { children: ReactNode }) {
  const [save, setSave] = useState<SaveData>(loadSave)
  const ref = useRef(save); ref.current = save
  const update = useCallback((fn: (s: SaveData) => SaveData) => {
    setSave((s) => {
      const n = fn(s)
      if (n.stickyNotes.date !== todayStr()) n.stickyNotes = defaultSave().stickyNotes
      n.stars = Math.min(MAX_STARS, Object.values(n.best).reduce((a, b) => a + b, 0))
      return n
    })
  }, [])
  const reset = useCallback(() => { clearSave(); clearAllDrafts(); setSave({ ...defaultSave(), settings: ref.current.settings, removeAds: ref.current.removeAds }) }, [])
  useEffect(() => { writeSave(save) }, [save])
  useEffect(() => { document.documentElement.dataset.theme = save.settings.dark ? 'dark' : 'light' }, [save.settings.dark])
  return <C.Provider value={{ save, update, reset }}>{children}</C.Provider>
}
