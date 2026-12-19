import { useEffect, useSyncExternalStore } from 'react'
import { isTyping } from './utils'
import { useKeybindings } from '../store/keybindings'

/** Central shortcut registry. Any widget can register actions; bindings are rebindable in Settings. */
export type HotAction = { id: string; label: string; group: string; defaultKeys: string; run: (e?: KeyboardEvent) => void; allowInInputs?: boolean }
const registry = new Map<string, HotAction>()
let version = 0
const subs = new Set<() => void>()
const emit = () => { version++; subs.forEach((f) => f()) }
export function registerAction(a: HotAction) { registry.set(a.id, a); emit(); return () => { if (registry.get(a.id) === a) { registry.delete(a.id); emit() } } }
export const getActions = () => [...registry.values()]
export function useActions() { useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => version); return getActions() }
export function useHotAction(a: HotAction, deps: unknown[] = []) { useEffect(() => registerAction(a), deps) } // eslint-disable-line

/** Normalise an event into "ctrl+shift+k" style. Letters/digits use e.code so Alt/Shift don't change them. */
export function comboFromEvent(e: KeyboardEvent) {
  let key = e.key
  if (/^Key[A-Z]$/.test(e.code)) key = e.code.slice(3).toLowerCase()
  else if (/^Digit\d$/.test(e.code)) key = e.code.slice(5)
  else if (key === ' ') key = 'space'
  else key = key.toLowerCase()
  if (['control', 'shift', 'alt', 'meta'].includes(key)) return ''
  const printablePunct = key.length === 1 && !/[a-z0-9]/.test(key)
  const mods = [e.ctrlKey && 'ctrl', e.metaKey && 'meta', e.altKey && 'alt', e.shiftKey && !printablePunct && 'shift'].filter(Boolean)
  return [...mods, key].join('+')
}
export const prettyKeys = (k: string) => k.split(' ').map((c) => c.split('+').map((p) => ({ ctrl: 'Ctrl', alt: 'Alt', shift: 'Shift', meta: '⌘', escape: 'Esc', space: 'Space' } as any)[p] ?? p.toUpperCase()).join('+')).join(' then ')

export function keysFor(id: string, overrides: Record<string, string>) { return overrides[id] ?? registry.get(id)?.defaultKeys ?? '' }
export function findConflicts(overrides: Record<string, string>) {
  const seen = new Map<string, string[]>()
  for (const a of registry.values()) { const k = keysFor(a.id, overrides); if (!k) continue; seen.set(k, [...(seen.get(k) ?? []), a.id]) }
  return [...seen.entries()].filter(([, ids]) => ids.length > 1)
}

/** Mount once at app root. Supports vim-style sequences like "g g". */
export function useGlobalHotkeys() {
  const overrides = useKeybindings((s) => s.overrides)
  useEffect(() => {
    let buffer = ''; let timer: number | undefined
    const onKey = (e: KeyboardEvent) => {
      const combo = comboFromEvent(e); if (!combo) return
      const typing = isTyping(e.target)
      const hasMod = /(ctrl|alt|meta)\+/.test(combo)
      const seq = buffer ? `${buffer} ${combo}` : combo
      const bindings = getActions().map((a) => ({ a, k: keysFor(a.id, overrides) })).filter((b) => b.k)
      const eligible = bindings.filter(({ a }) => !typing || hasMod || a.allowInInputs || combo === 'escape')
      const hit = eligible.find((b) => b.k === seq) ?? (buffer ? undefined : undefined)
      if (hit) { e.preventDefault(); buffer = ''; hit.a.run(e); return }
      if (!typing && eligible.some((b) => b.k.startsWith(seq + ' '))) {
        buffer = seq; clearTimeout(timer); timer = window.setTimeout(() => (buffer = ''), 900); e.preventDefault(); return
      }
      if (buffer) { buffer = ''; const single = eligible.find((b) => b.k === combo); if (single) { e.preventDefault(); single.a.run(e) } }
    }
    window.addEventListener('keydown', onKey)
    return () => { window.removeEventListener('keydown', onKey); clearTimeout(timer) }
  }, [overrides])
}
