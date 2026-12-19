import { create } from 'zustand'
import type { Media } from '../lib/api'
type UI = {
  palette: null | { mode: 'search' | 'command'; initial?: string }; settings: boolean; help: boolean; edit: boolean; focus: boolean
  capture: null | 'note' | 'todo'; trailer: null | { media: Media; type: 'movie' | 'tv' }; shortcutEditor: null | { id?: string }
  set: (p: Partial<Omit<UI, 'set'>>) => void
}
export const useUI = create<UI>((set) => ({ palette: null, settings: false, help: false, edit: false, focus: false, capture: null, trailer: null, shortcutEditor: null, set: (p) => set(p) }))
