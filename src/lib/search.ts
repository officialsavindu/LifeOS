import { ENGINES, useSettings } from '../store/settings'
import { useShortcuts } from '../store/shortcuts'
import { useData } from '../store/data'
import { launch, openUrl } from './open'

export function parseQuery(raw: string) {
  const q = raw.trim(); const [first, ...rest] = q.split(/\s+/)
  if (rest.length && ENGINES[first.toLowerCase()]) return { engine: first.toLowerCase(), text: rest.join(' ') }
  return { engine: useSettings.getState().engine, text: q }
}
export const engineUrl = (engine: string, text: string) => ENGINES[engine].url.replace('%s', encodeURIComponent(text))
export function matchShortcuts(q: string) {
  const s = q.trim().toLowerCase(); if (!s) return []
  return useShortcuts.getState().items.filter((x) => x.name.toLowerCase().startsWith(s) || x.name.toLowerCase().includes(s)).slice(0, 5)
}
/** Executes a plain search-bar submit. Returns 'tmdb' when the caller should show in-app TMDB results. */
export function runSearch(raw: string): 'tmdb' | void {
  const q = raw.trim(); if (!q) return
  if (/^https?:\/\//i.test(q) || /^[\w-]+\.[a-z]{2,}(\/|$)/i.test(q)) return openUrl(q.startsWith('http') ? q : `https://${q}`)
  const { engine, text } = parseQuery(q)
  useData.getState().pushSearch(q)
  if (engine === 'tmdb') return 'tmdb'
  if (!q.includes(' ') || engine === useSettings.getState().engine) {
    const sc = matchShortcuts(q)[0]
    if (sc && sc.name.toLowerCase() === q.toLowerCase()) { useShortcuts.getState().track(sc.id); return launch(sc.url, sc.appUrl) }
  }
  openUrl(engineUrl(engine, text))
}
