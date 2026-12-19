import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { uid } from '../lib/utils'
export type WatchItem = { id: number; type: 'movie' | 'tv'; title: string; poster: string | null; date: string; watched: boolean; inCinemas?: boolean }
export type BacklogItem = { id: string; name: string; status: 'Playing' | 'Backlog' | 'Finished' | 'Dropped'; notes: string; hours?: number; wishlist?: boolean; released?: string }
export type Todo = { id: string; text: string; done: boolean; priority: 'low' | 'med' | 'high'; due?: string; tags: string[] }
export type Note = { id: string; text: string; updated: number }
export type Bookmark = { id: string; title: string; url: string }
export type Snippet = { id: string; label: string; text: string }
export type Countdown = { id: string; label: string; target: string; created: number }
export type Habit = { id: string; name: string; days: string[] }
export type Data = { watchlist: WatchItem[]; backlog: BacklogItem[]; todos: Todo[]; notes: Note[]; bookmarks: Bookmark[]; snippets: Snippet[]; countdowns: Countdown[]; habits: Habit[]; searchHistory: string[] }
type Coll = Exclude<keyof Data, 'searchHistory'>
type Api = {
  add: <K extends Coll>(k: K, item: Data[K][number]) => void
  upsert: <K extends Coll>(k: K, id: string | number, p: Partial<Data[K][number]>) => void
  remove: <K extends Coll>(k: K, id: string | number) => void
  pushSearch: (q: string) => void
}
export const useData = create<Data & Api>()(persist((set) => ({
  watchlist: [], backlog: [], todos: [], notes: [{ id: uid(), text: '# Welcome to LifeOS\nPress **?** for keyboard shortcuts.', updated: Date.now() }],
  bookmarks: [], snippets: [{ id: uid(), label: 'Gamertag', text: 'PlayerOne#1337' }], countdowns: [], habits: [{ id: uid(), name: 'Drink water', days: [] }, { id: uid(), name: 'Stretch', days: [] }], searchHistory: [],
  add: (k, item) => set((s) => ({ [k]: [item, ...(s[k] as any[])] } as any)),
  upsert: (k, id, p) => set((s) => ({ [k]: (s[k] as any[]).map((x) => (x.id === id ? { ...x, ...p } : x)) } as any)),
  remove: (k, id) => set((s) => ({ [k]: (s[k] as any[]).filter((x) => x.id !== id) } as any)),
  pushSearch: (q) => set((s) => ({ searchHistory: [q, ...s.searchHistory.filter((h) => h !== q)].slice(0, 30) })),
}), { name: 'lifeos-data' }))
export const newId = uid

/** Export/import every lifeos-* localStorage key. */
export function exportAll() {
  const out: Record<string, unknown> = {}
  for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i)!; if (k.startsWith('lifeos-')) out[k] = JSON.parse(localStorage.getItem(k)!) }
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([JSON.stringify(out, null, 2)], { type: 'application/json' })), download: `lifeos-backup-${new Date().toISOString().slice(0, 10)}.json` })
  a.click()
}
export async function importAll(file: File) {
  const j = JSON.parse(await file.text())
  Object.entries(j).forEach(([k, v]) => k.startsWith('lifeos-') && localStorage.setItem(k, JSON.stringify(v)))
  location.reload()
}
