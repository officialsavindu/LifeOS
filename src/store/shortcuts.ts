import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { uid } from '../lib/utils'
export const GROUPS = ['Gaming', 'Streaming', 'Social', 'Dev', 'Work'] as const
export type Shortcut = { id: string; name: string; url: string; appUrl?: string; icon: { type: 'favicon' | 'emoji' | 'image'; value?: string }; group: string; pinned: boolean; hotkey?: string }
const s = (name: string, url: string, group: string, appUrl?: string): Shortcut => ({ id: uid(), name, url, group, appUrl, pinned: true, icon: { type: 'favicon' } })
const DEFAULTS: Shortcut[] = [
  s('YouTube', 'https://youtube.com', 'Streaming'), s('Twitch', 'https://twitch.tv', 'Streaming'), s('Steam', 'https://store.steampowered.com', 'Gaming', 'steam://open/main'),
  s('Epic Games', 'https://store.epicgames.com', 'Gaming', 'com.epicgames.launcher://store'), s('Discord', 'https://discord.com/app', 'Social', 'discord://'), s('Reddit', 'https://reddit.com', 'Social'),
  s('GitHub', 'https://github.com', 'Dev'), s('Netflix', 'https://netflix.com', 'Streaming'), s('Prime Video', 'https://primevideo.com', 'Streaming'),
  s('IMDb', 'https://imdb.com', 'Streaming'), s('Letterboxd', 'https://letterboxd.com', 'Social'), s('X', 'https://x.com', 'Social'),
  s('ChatGPT', 'https://chatgpt.com', 'Work'), s('Claude', 'https://claude.ai', 'Work'), s('Gmail', 'https://mail.google.com', 'Work'), s('Spotify', 'https://open.spotify.com', 'Streaming', 'spotify:'),
]
type St = {
  items: Shortcut[]; usage: Record<string, number>; recent: string[]
  add: (s: Omit<Shortcut, 'id'>) => void; update: (id: string, p: Partial<Shortcut>) => void; remove: (id: string) => void
  move: (from: number, to: number) => void; track: (id: string) => void
}
export const useShortcuts = create<St>()(persist((set) => ({
  items: DEFAULTS, usage: {}, recent: [],
  add: (sc) => set((st) => ({ items: [...st.items, { ...sc, id: uid() }] })),
  update: (id, p) => set((st) => ({ items: st.items.map((x) => (x.id === id ? { ...x, ...p } : x)) })),
  remove: (id) => set((st) => ({ items: st.items.filter((x) => x.id !== id) })),
  move: (from, to) => set((st) => { const a = [...st.items]; const [m] = a.splice(from, 1); a.splice(to, 0, m); return { items: a } }),
  track: (id) => set((st) => ({ usage: { ...st.usage, [id]: (st.usage[id] ?? 0) + 1 }, recent: [id, ...st.recent.filter((r) => r !== id)].slice(0, 8) })),
}), { name: 'lifeos-shortcuts' }))
