import clsx, { type ClassValue } from 'clsx'
export const cn = (...c: ClassValue[]) => clsx(c)
export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)
export function timeAgo(d: string | number | Date) {
  const s = Math.max(1, (Date.now() - +new Date(d)) / 1000)
  if (!isFinite(s)) return ''
  const u: [number, string][] = [[31536000, 'y'], [2592000, 'mo'], [86400, 'd'], [3600, 'h'], [60, 'm']]
  for (const [n, l] of u) if (s >= n) return `${Math.floor(s / n)}${l} ago`
  return 'just now'
}
export function countdown(d: string | Date) {
  const ms = +new Date(d) - Date.now()
  if (ms <= 0) return 'Out now'
  const days = Math.floor(ms / 864e5)
  if (days >= 1) return `${days}d ${Math.floor((ms % 864e5) / 36e5)}h`
  return `${Math.floor(ms / 36e5)}h ${Math.floor((ms % 36e5) / 6e4)}m`
}
export const fmtDate = (d: string | Date, o: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }) => new Date(d).toLocaleDateString('en-GB', o)
export const today = () => new Date().toISOString().slice(0, 10)
export const addDays = (n: number) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10)
export const favicon = (url: string) => { try { return `https://www.google.com/s2/favicons?domain=${new URL(url).hostname}&sz=64` } catch { return '' } }
export const isTyping = (el: EventTarget | null) => { const t = el as HTMLElement | null; return !!t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable) }
export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
