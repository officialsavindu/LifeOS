import { useEffect } from 'react'
import { useSettings, ACCENTS } from './store/settings'
import { useUI } from './store/ui'
import { useLayout } from './store/layout'
import { PRESETS, type PresetId } from './widgets/registry'
import { useGlobalHotkeys, useHotAction } from './lib/hotkeys'
import { Header } from './components/Header'
import { SearchBar } from './components/SearchBar'
import { ShortcutsDock, ShortcutEditor } from './components/ShortcutsDock'
import { Grid } from './components/Grid'
import { CommandPalette } from './components/CommandPalette'
import { SettingsPanel } from './components/SettingsPanel'
import { HelpModal } from './components/HelpModal'
import { QuickCapture, QuickCaptureFab } from './components/QuickCapture'
import { TrailerModal } from './components/TrailerModal'

const SECTIONS = { g: 'gaming', m: 'movies', c: 'calendar', u: 'utilities', p: 'productivity' } as const
function jumpSection(s: string) {
  const el = [...document.querySelectorAll<HTMLElement>(`[data-section="${s}"]`)].sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top)[0]
  el?.scrollIntoView({ behavior: 'smooth', block: 'start' }); el?.focus()
}

function useGlobalActions() {
  const ui = useUI.getState; const S = useSettings.getState; const L = useLayout.getState
  useHotAction({ id: 'palette', label: 'Open command palette', group: 'General', defaultKeys: 'ctrl+k', allowInInputs: true, run: () => ui().set({ palette: ui().palette ? null : { mode: 'command' } }) })
  useHotAction({ id: 'help', label: 'Keyboard shortcuts help', group: 'General', defaultKeys: '?', run: () => ui().set({ help: true }) })
  useHotAction({ id: 'settings', label: 'Open settings', group: 'General', defaultKeys: ',', run: () => ui().set({ settings: true }) })
  useHotAction({ id: 'theme', label: 'Toggle theme', group: 'View', defaultKeys: 't', run: () => S().set({ theme: S().theme === 'dark' ? 'light' : 'dark' }) })
  useHotAction({ id: 'focus', label: 'Toggle Focus Mode', group: 'View', defaultKeys: 'f', run: () => ui().set({ focus: !ui().focus }) })
  useHotAction({ id: 'edit', label: 'Toggle edit layout mode', group: 'View', defaultKeys: 'e', run: () => ui().set({ edit: !ui().edit }) })
  useHotAction({ id: 'lock', label: 'Lock / unlock layout', group: 'View', defaultKeys: 'l', run: () => L().toggleLock() })
  useHotAction({ id: 'escape', label: 'Exit edit mode / close', group: 'General', defaultKeys: 'escape', allowInInputs: true, run: () => { const u = ui(); if (u.palette || u.settings || u.help || u.capture || u.trailer || u.shortcutEditor) u.set({ palette: null, settings: false, help: false, capture: null, trailer: null, shortcutEditor: null }); else if (u.edit) u.set({ edit: false }); else if (u.focus) u.set({ focus: false }); else (document.activeElement as HTMLElement)?.blur() } })
  useHotAction({ id: 'note', label: 'New note', group: 'Capture', defaultKeys: 'n', run: () => ui().set({ capture: 'note' }) })
  useHotAction({ id: 'todo', label: 'New to-do', group: 'Capture', defaultKeys: 'shift+n', run: () => ui().set({ capture: 'todo' }) })
  useHotAction({ id: 'capture', label: 'Quick capture (anywhere)', group: 'Capture', defaultKeys: 'ctrl+shift+n', allowInInputs: true, run: () => ui().set({ capture: 'note' }) })
  useHotAction({ id: 'addShortcut', label: 'Add shortcut', group: 'Shortcuts', defaultKeys: 's', run: () => ui().set({ shortcutEditor: {} }) })
  useHotAction({ id: 'timer.start', label: 'Start focus timer', group: 'Productivity', defaultKeys: '', run: () => { jumpSection('productivity'); window.dispatchEvent(new CustomEvent('lifeos:timer', { detail: 'start' })) } })
  ;(Object.keys(PRESETS) as PresetId[]).forEach((p, i) => useHotAction({ id: `preset.${p}`, label: `Layout: ${PRESETS[p].name}`, group: 'Layouts', defaultKeys: `ctrl+shift+${i + 1}`, allowInInputs: true, run: () => L().setPreset(p) })) // stable order → hooks OK
  Object.entries(SECTIONS).forEach(([k, s]) => useHotAction({ id: `jump.${s}`, label: `Jump to ${s[0].toUpperCase() + s.slice(1)}`, group: 'Navigation', defaultKeys: `g ${k === 'g' ? 'g' : k}`, run: () => { if (ui().focus) ui().set({ focus: false }); setTimeout(() => jumpSection(s), 50) } }))
}

function useApplyAppearance() {
  const { theme, accent, blur, opacity, background } = useSettings()
  useEffect(() => {
    const r = document.documentElement
    r.classList.toggle('light', theme === 'light'); r.classList.toggle('dark', theme === 'dark')
    r.style.setProperty('--accent', ACCENTS[accent].accent); r.style.setProperty('--accent2', ACCENTS[accent].accent2)
    r.style.setProperty('--blur', `${blur}px`); r.style.setProperty('--card-alpha', String(opacity / 100))
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', theme === 'dark' ? '#05070d' : '#eef2f8')
  }, [theme, accent, blur, opacity])
  return background.type === 'animated' ? { className: 'bg-animated' } : { style: { background: background.type === 'image' ? `center/cover fixed url(${background.value})` : background.value } }
}

export default function App() {
  useGlobalHotkeys(); useGlobalActions()
  const bg = useApplyAppearance()
  const ui = useUI()
  return (
    <div {...bg} className={`min-h-screen ${bg.className ?? ''}`} style={(bg as any).style}>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-accent focus:px-3 focus:py-2 focus:text-bg">Skip to content</a>
      <div className="relative z-10 mx-auto flex max-w-[1680px] flex-col gap-5 px-4 py-6 md:px-8">
        <Header />
        <div className={ui.focus ? 'flex min-h-[55vh] flex-col justify-center gap-6' : 'flex flex-col gap-5'}>
          <SearchBar />
          <ShortcutsDock />
        </div>
        {ui.focus ? <p className="text-center text-xs text-muted">Focus Mode — press <b>F</b> or <b>Esc</b> to exit</p> : <main id="main"><Grid /></main>}
        {!ui.focus && <footer className="pb-16 text-center text-[11px] text-muted">LifeOS · Movie & TV data from <a className="underline" href="https://www.themoviedb.org" target="_blank" rel="noreferrer">TMDB</a> (not endorsed or certified by TMDB) · Streaming availability by <a className="underline" href="https://www.justwatch.com" target="_blank" rel="noreferrer">JustWatch</a> · Game data from <a className="underline" href="https://rawg.io" target="_blank" rel="noreferrer">RAWG</a></footer>}
      </div>
      {!ui.focus && <QuickCaptureFab />}
      {ui.palette && <CommandPalette key={ui.palette.mode + (ui.palette.initial ?? '')} />}
      {ui.shortcutEditor && <ShortcutEditor key={ui.shortcutEditor.id ?? 'new'} />}
      <SettingsPanel /><HelpModal /><QuickCapture /><TrailerModal />
    </div>
  )
}
