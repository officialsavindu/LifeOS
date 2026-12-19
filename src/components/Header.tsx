import { useEffect, useState } from 'react'
import { Settings, Keyboard, Moon, Sun, LayoutGrid, Lock, Unlock, Focus, Command } from 'lucide-react'
import { useSettings } from '../store/settings'
import { useUI } from '../store/ui'
import { useLayout } from '../store/layout'
import { PRESETS, type PresetId } from '../widgets/registry'
import { cn } from '../lib/utils'

const TIPS = ['Press / to search, Ctrl+K for commands.', 'Alt+1…9 opens your pinned shortcuts.', 'G then M jumps to Movies.', 'Ctrl+Shift+1–4 switches layout presets.', 'Prefix “tmdb” to search movies inside LifeOS.', 'Press F for Focus Mode.', 'Right-click a shortcut to edit or move it.', 'Ctrl+Shift+N captures a note from anywhere.', 'Export your data from Settings → Data.']
export function useNow(ms = 1000) { const [n, setN] = useState(() => new Date()); useEffect(() => { const t = setInterval(() => setN(new Date()), ms); return () => clearInterval(t) }, [ms]); return n }

export function Header() {
  const now = useNow(); const { name, theme, set } = useSettings()
  const ui = useUI(); const { preset, setPreset, locked, toggleLock } = useLayout()
  const [tip, setTip] = useState(0)
  useEffect(() => { const t = setInterval(() => setTip((i) => (i + 1) % TIPS.length), 9000); return () => clearInterval(t) }, [])
  const h = now.getHours(); const greet = h < 5 ? 'Late night grind' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
  return (
    <header className="flex flex-wrap items-end gap-4">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-muted">{now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
        <h1 className="font-display text-2xl font-bold md:text-3xl">{greet}, <span className="neon-text text-accent">{name}</span></h1>
        <p className="mt-0.5 text-xs text-muted" aria-live="polite">💡 {TIPS[tip]}</p>
      </div>
      <time className="ml-auto font-display text-4xl font-bold tabular-nums tracking-wider text-fg/90 md:text-5xl" dateTime={now.toISOString()}>{now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}<span className="text-lg text-muted">:{String(now.getSeconds()).padStart(2, '0')}</span></time>
      {!ui.focus && (
        <nav aria-label="Dashboard controls" className="flex w-full flex-wrap items-center gap-2">
          <div role="radiogroup" aria-label="Layout preset" className="glass flex gap-1 rounded-xl p-1">
            {(Object.keys(PRESETS) as PresetId[]).map((p, i) => <button key={p} role="radio" aria-checked={preset === p} title={`Ctrl+Shift+${i + 1}`} onClick={() => setPreset(p)} className={cn('rounded-lg px-3 py-1 text-xs font-semibold transition', preset === p ? 'bg-accent/20 text-accent shadow-neon' : 'text-muted hover:text-fg')}>{PRESETS[p].icon} {PRESETS[p].name}</button>)}
          </div>
          <div className="ml-auto flex items-center gap-1">
            <button className={cn('btn-ghost', ui.edit && 'text-accent')} aria-pressed={ui.edit} onClick={() => ui.set({ edit: !ui.edit })}><LayoutGrid size={14} /> {ui.edit ? 'Done editing' : 'Edit layout'}</button>
            <button className="icon-btn" aria-label={locked ? 'Unlock layout' : 'Lock layout'} title="Lock layout" onClick={toggleLock}>{locked ? <Lock size={15} /> : <Unlock size={15} />}</button>
            <button className="icon-btn" aria-label="Focus mode" title="Focus mode (F)" onClick={() => ui.set({ focus: true })}><Focus size={15} /></button>
            <button className="icon-btn" aria-label="Toggle theme" title="Toggle theme (T)" onClick={() => set({ theme: theme === 'dark' ? 'light' : 'dark' })}>{theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}</button>
            <button className="icon-btn" aria-label="Command palette" title="Ctrl+K" onClick={() => ui.set({ palette: { mode: 'command' } })}><Command size={15} /></button>
            <button className="icon-btn" aria-label="Keyboard shortcuts" title="?" onClick={() => ui.set({ help: true })}><Keyboard size={15} /></button>
            <button className="icon-btn" aria-label="Settings" onClick={() => ui.set({ settings: true })}><Settings size={15} /></button>
          </div>
        </nav>
      )}
    </header>
  )
}
