import { create } from 'zustand'
import { persist } from 'zustand/middleware'
export const ACCENTS = {
  'Cyber Blue': { accent: '34 211 238', accent2: '59 130 246' },
  'Toxic Green': { accent: '132 255 87', accent2: '16 185 129' },
  'Synthwave Purple': { accent: '192 132 252', accent2: '236 72 153' },
  Crimson: { accent: '244 63 94', accent2: '251 146 60' },
} as const
export type AccentName = keyof typeof ACCENTS
export const ENGINES: Record<string, { name: string; url: string }> = {
  g: { name: 'Google', url: 'https://www.google.com/search?q=%s' },
  ddg: { name: 'DuckDuckGo', url: 'https://duckduckgo.com/?q=%s' },
  b: { name: 'Bing', url: 'https://www.bing.com/search?q=%s' },
  yt: { name: 'YouTube', url: 'https://www.youtube.com/results?search_query=%s' },
  r: { name: 'Reddit', url: 'https://www.reddit.com/search/?q=%s' },
  gh: { name: 'GitHub', url: 'https://github.com/search?q=%s' },
  steam: { name: 'Steam', url: 'https://store.steampowered.com/search/?term=%s' },
  imdb: { name: 'IMDb', url: 'https://www.imdb.com/find/?q=%s' },
  wiki: { name: 'Wikipedia', url: 'https://en.wikipedia.org/w/index.php?search=%s' },
  hltb: { name: 'HowLongToBeat', url: 'https://howlongtobeat.com/?q=%s' },
  amz: { name: 'Amazon', url: 'https://www.amazon.com/s?k=%s' },
  tmdb: { name: 'TMDB (in app)', url: 'app:tmdb' },
}
export type Settings = {
  name: string; theme: 'dark' | 'light'; accent: AccentName
  platforms: string[]; genres: string[]; services: number[]; region: string
  engine: string; background: { type: 'solid' | 'gradient' | 'image' | 'animated'; value: string }
  blur: number; opacity: number; openMode: 'same' | 'new' | 'background'; preferApp: boolean
  city: { name: string; lat: number; lon: number }; zones: string[]; currencies: string[]
}
export const useSettings = create<Settings & { set: (p: Partial<Settings>) => void }>()(persist((set) => ({
  name: 'Player One', theme: 'dark', accent: 'Cyber Blue',
  platforms: ['PC', 'PS5'], genres: ['Sci-Fi', 'Superhero'], services: [8, 119, 337], region: 'LK',
  engine: 'g', background: { type: 'animated', value: '' }, blur: 16, opacity: 55, openMode: 'new', preferApp: true,
  city: { name: 'Colombo', lat: 6.9271, lon: 79.8612 }, zones: ['Europe/London', 'America/New_York', 'Asia/Tokyo'], currencies: ['USD', 'EUR', 'GBP', 'INR', 'AUD'],
  set: (p) => set(p),
}), { name: 'lifeos-settings' }))
