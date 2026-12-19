import { lazy, type ComponentType, type LazyExoticComponent } from 'react'
import type { Layout } from 'react-grid-layout'
export type Section = 'gaming' | 'movies' | 'calendar' | 'utilities' | 'productivity'
type Def = { title: string; section: Section; icon: string; Comp: LazyExoticComponent<ComponentType> }
// Code-split by section — each group is its own chunk.
const G = () => import('./GamingWidgets'), M = () => import('./MovieWidgets'), C = () => import('./CalendarWidget'), U = () => import('./UtilityWidgets'), P = () => import('./ProductivityWidgets')
const L = (imp: () => Promise<any>, name: string) => lazy(() => imp().then((m) => ({ default: m[name] })))
export const WIDGETS: Record<string, Def> = {
  news: { title: 'Gaming News', section: 'gaming', icon: '📰', Comp: L(G, 'GamingNews') },
  releases: { title: 'Upcoming Games', section: 'gaming', icon: '🎮', Comp: L(G, 'UpcomingGames') },
  deals: { title: 'Free Games & Deals', section: 'gaming', icon: '🏷️', Comp: L(G, 'Deals') },
  steam: { title: 'Trending on Steam', section: 'gaming', icon: '🔥', Comp: L(G, 'SteamTrending') },
  backlog: { title: 'Backlog & Wishlist', section: 'gaming', icon: '📚', Comp: L(G, 'Backlog') },
  status: { title: 'Service Status', section: 'gaming', icon: '📡', Comp: L(G, 'ServiceStatus') },
  movies: { title: 'Popular Right Now', section: 'movies', icon: '🍿', Comp: L(M, 'PopularMovies') },
  upcomingMovies: { title: 'Upcoming Movies', section: 'movies', icon: '🎬', Comp: L(M, 'UpcomingMovies') },
  series: { title: 'Series: Upcoming & Returning', section: 'movies', icon: '📺', Comp: L(M, 'Series') },
  streaming: { title: 'New on Streaming in LK', section: 'movies', icon: '📡', Comp: L(M, 'Streaming') },
  cinemas: { title: 'Now Showing in Sri Lanka', section: 'movies', icon: '🎟️', Comp: L(M, 'Cinemas') },
  watchlist: { title: 'Watchlist', section: 'movies', icon: '👀', Comp: L(M, 'Watchlist') },
  calendar: { title: 'Geek Calendar', section: 'calendar', icon: '🗓️', Comp: L(C, 'GeekCalendar') },
  weather: { title: 'Weather', section: 'utilities', icon: '⛅', Comp: L(U, 'Weather') },
  currency: { title: 'Rates → LKR', section: 'utilities', icon: '💱', Comp: L(U, 'Currency') },
  clock: { title: 'World Clock', section: 'utilities', icon: '🌍', Comp: L(U, 'WorldClock') },
  technews: { title: 'Tech & Geek News', section: 'utilities', icon: '🛰️', Comp: L(U, 'TechNews') },
  bookmarks: { title: 'Bookmarks', section: 'utilities', icon: '🔖', Comp: L(U, 'Bookmarks') },
  notes: { title: 'Quick Notes', section: 'utilities', icon: '📝', Comp: L(U, 'Notes') },
  inspiration: { title: 'Daily Inspiration', section: 'utilities', icon: '✨', Comp: L(U, 'Inspiration') },
  todo: { title: 'To-do', section: 'productivity', icon: '✅', Comp: L(P, 'Todos') },
  timer: { title: 'Focus Timer', section: 'productivity', icon: '⏱️', Comp: L(P, 'FocusTimer') },
  snippets: { title: 'Snippets Shelf', section: 'productivity', icon: '📋', Comp: L(P, 'Snippets') },
  countdowns: { title: 'Countdowns', section: 'productivity', icon: '⏳', Comp: L(P, 'Countdowns') },
  system: { title: 'System', section: 'productivity', icon: '🖥️', Comp: L(P, 'SystemInfo') },
  habits: { title: 'Habits & Streaks', section: 'productivity', icon: '🔥', Comp: L(P, 'Habits') },
}
/** Pack [id, w, h] rows into a 12-col grid. */
function pack(items: [string, number, number][]): Layout[] {
  const heights = Array(12).fill(0); const out: Layout[] = []
  for (const [i, w, h] of items) {
    let best = 0, bestY = Infinity
    for (let x = 0; x <= 12 - w; x++) { const y = Math.max(...heights.slice(x, x + w)); if (y < bestY) { bestY = y; best = x } }
    out.push({ i, x: best, y: bestY, w, h, minW: 2, minH: 3 }); for (let x = best; x < best + w; x++) heights[x] = bestY + h
  }
  return out
}
const all = Object.keys(WIDGETS)
const fill = (first: [string, number, number][]) => pack([...first, ...all.filter((id) => !first.some(([f]) => f === id)).map((id): [string, number, number] => [id, 4, 8])])
export const PRESETS = {
  gaming: { name: 'Gaming Mode', icon: '🎮', layout: () => fill([['news', 5, 12], ['releases', 4, 12], ['status', 3, 4], ['clock', 3, 8], ['deals', 6, 10], ['steam', 3, 10], ['backlog', 3, 10], ['timer', 3, 8], ['calendar', 6, 10]]) },
  movie: { name: 'Movie Night', icon: '🍿', layout: () => fill([['movies', 8, 11], ['watchlist', 4, 11], ['upcomingMovies', 6, 11], ['series', 6, 11], ['streaming', 8, 11], ['cinemas', 4, 11], ['calendar', 6, 10]]) },
  work: { name: 'Work/Study', icon: '💼', layout: () => fill([['todo', 4, 11], ['timer', 4, 8], ['notes', 4, 11], ['clock', 4, 8], ['weather', 4, 8], ['habits', 4, 8], ['snippets', 4, 8], ['technews', 4, 11], ['countdowns', 4, 8]]) },
  minimal: { name: 'Minimal', icon: '◽', layout: () => pack([['clock', 4, 7], ['weather', 4, 7], ['todo', 4, 7]]) },
}
export type PresetId = keyof typeof PRESETS
export const MINIMAL_ONLY = ['clock', 'weather', 'todo']
