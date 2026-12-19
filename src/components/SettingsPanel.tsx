import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Download, Upload, RotateCcw } from 'lucide-react'
import { useUI } from '../store/ui'
import { useSettings, ACCENTS, ENGINES, type AccentName } from '../store/settings'
import { useKeybindings } from '../store/keybindings'
import { useLayout } from '../store/layout'
import { exportAll, importAll } from '../store/data'
import { useActions, keysFor, prettyKeys, comboFromEvent, findConflicts } from '../lib/hotkeys'
import { tmdbApi, IMG } from '../lib/api'
import { WIDGETS } from '../widgets/registry'
import { cn } from '../lib/utils'
import { Modal, Tabs, Kbd } from './ui'

const PLATFORMS = ['PC', 'PS5', 'Xbox', 'Switch']; const GENRES = ['Sci-Fi', 'Superhero', 'Fantasy', 'Horror', 'Anime-adjacent', 'Action', 'Thriller', 'Comedy']
const toggle = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v])

export function SettingsPanel() {
  const open = useUI((s) => s.settings); const setUI = useUI((s) => s.set)
  const [tab, setTab] = useState<'General' | 'Look' | 'Taste' | 'Keyboard' | 'Widgets' | 'Data'>('General')
  return (
    <Modal open={open} onClose={() => setUI({ settings: false })} title="Settings" wide>
      <Tabs tabs={['General', 'Look', 'Taste', 'Keyboard', 'Widgets', 'Data'] as const} value={tab} onChange={setTab} />
      <div className="max-h-[62vh] overflow-y-auto pr-1 scroll-thin">
        {tab === 'General' && <General />}{tab === 'Look' && <Look />}{tab === 'Taste' && <Taste />}{tab === 'Keyboard' && <Keys />}{tab === 'Widgets' && <WidgetToggles />}{tab === 'Data' && <DataTab />}
      </div>
    </Modal>
  )
}
function General() {
  const s = useSettings()
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <div><label className="label" htmlFor="st-name">Your name</label><input id="st-name" className="input" value={s.name} onChange={(e) => s.set({ name: e.target.value })} /></div>
      <div><label className="label" htmlFor="st-region">Region</label><input id="st-region" className="input uppercase" maxLength={2} value={s.region} onChange={(e) => s.set({ region: e.target.value.toUpperCase() })} /></div>
      <div><label className="label" htmlFor="st-engine">Default search engine</label><select id="st-engine" className="input" value={s.engine} onChange={(e) => s.set({ engine: e.target.value })}>{Object.entries(ENGINES).filter(([k]) => k !== 'tmdb').map(([k, v]) => <option key={k} value={k}>{v.name} ({k})</option>)}</select></div>
      <div><label className="label" htmlFor="st-open">Open shortcuts in</label><select id="st-open" className="input" value={s.openMode} onChange={(e) => s.set({ openMode: e.target.value as any })}><option value="same">Same tab</option><option value="new">New tab</option><option value="background">Background tab (best effort)</option></select></div>
      <label className="flex items-center gap-2 text-sm md:col-span-2"><input type="checkbox" checked={s.preferApp} onChange={(e) => s.set({ preferApp: e.target.checked })} /> Launch desktop apps (steam://, discord://, spotify:) when available, fall back to web</label>
      <div className="md:col-span-2"><label className="label" htmlFor="st-zones">World clock zones (comma separated IANA names)</label><input id="st-zones" className="input" defaultValue={s.zones.join(', ')} onBlur={(e) => s.set({ zones: e.target.value.split(',').map((z) => z.trim()).filter(Boolean).slice(0, 3) })} /></div>
    </div>
  )
}
function Look() {
  const s = useSettings()
  const onImg = (f?: File) => { if (!f) return; const r = new FileReader(); r.onload = () => s.set({ background: { type: 'image', value: String(r.result) } }); r.readAsDataURL(f) }
  return (
    <div className="grid gap-5">
      <div><span className="label">Theme</span><div className="flex gap-2">{(['dark', 'light'] as const).map((t) => <button key={t} className={cn('chip capitalize', s.theme === t && 'chip-on')} onClick={() => s.set({ theme: t })}>{t}</button>)}</div></div>
      <div><span className="label">Accent</span><div className="flex flex-wrap gap-2">{(Object.keys(ACCENTS) as AccentName[]).map((a) => <button key={a} onClick={() => s.set({ accent: a })} aria-pressed={s.accent === a} className={cn('flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold', s.accent === a ? 'border-fg' : 'border-line/50')}><span className="h-4 w-4 rounded-full" style={{ background: `rgb(${ACCENTS[a].accent})`, boxShadow: `0 0 12px rgb(${ACCENTS[a].accent})` }} />{a}</button>)}</div></div>
      <div><span className="label">Background</span>
        <div className="flex flex-wrap gap-2">{(['animated', 'gradient', 'solid', 'image'] as const).map((t) => <button key={t} className={cn('chip capitalize', s.background.type === t && 'chip-on')} onClick={() => s.set({ background: { type: t, value: t === 'solid' ? '#05070d' : t === 'gradient' ? 'linear-gradient(135deg,#0f0c29,#302b63,#24243e)' : s.background.value } })}>{t}</button>)}</div>
        {s.background.type === 'solid' && <input aria-label="Background color" type="color" className="mt-2" value={s.background.value || '#05070d'} onChange={(e) => s.set({ background: { type: 'solid', value: e.target.value } })} />}
        {s.background.type === 'gradient' && <input aria-label="CSS gradient" className="input mt-2" value={s.background.value} onChange={(e) => s.set({ background: { type: 'gradient', value: e.target.value } })} />}
        {s.background.type === 'image' && <input aria-label="Upload background" type="file" accept="image/*" className="mt-2 text-sm" onChange={(e) => onImg(e.target.files?.[0])} />}
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div><label className="label" htmlFor="st-blur">Card blur: {s.blur}px</label><input id="st-blur" type="range" min={0} max={40} value={s.blur} onChange={(e) => s.set({ blur: +e.target.value })} className="w-full accent-[rgb(var(--accent))]" /></div>
        <div><label className="label" htmlFor="st-op">Card opacity: {s.opacity}%</label><input id="st-op" type="range" min={10} max={100} value={s.opacity} onChange={(e) => s.set({ opacity: +e.target.value })} className="w-full accent-[rgb(var(--accent))]" /></div>
      </div>
    </div>
  )
}
function Taste() {
  const s = useSettings()
  const prov = useQuery({ queryKey: ['providers', s.region], queryFn: tmdbApi.providers, staleTime: 864e5 })
  return (
    <div className="grid gap-5">
      <div><span className="label">Favourite platforms</span><div className="flex flex-wrap gap-2">{PLATFORMS.map((p) => <button key={p} className={cn('chip', s.platforms.includes(p) && 'chip-on')} aria-pressed={s.platforms.includes(p)} onClick={() => s.set({ platforms: toggle(s.platforms, p) })}>{p}</button>)}</div></div>
      <div><span className="label">Favourite genres</span><div className="flex flex-wrap gap-2">{GENRES.map((g) => <button key={g} className={cn('chip', s.genres.includes(g) && 'chip-on')} aria-pressed={s.genres.includes(g)} onClick={() => s.set({ genres: toggle(s.genres, g) })}>{g}</button>)}</div></div>
      <div><span className="label">Streaming services you own ({s.region})</span>
        <div className="flex flex-wrap gap-2">{(prov.data?.results ?? []).sort((a, b) => a.display_priority - b.display_priority).slice(0, 24).map((p) => (
          <button key={p.provider_id} aria-pressed={s.services.includes(p.provider_id)} onClick={() => s.set({ services: toggle(s.services, p.provider_id) })} className={cn('flex items-center gap-2 rounded-lg border px-2 py-1 text-xs', s.services.includes(p.provider_id) ? 'border-accent bg-accent/10' : 'border-line/50 opacity-70')}>
            {p.logo_path && <img src={IMG(p.logo_path, 'w92')} alt="" className="h-5 w-5 rounded" />}{p.provider_name}</button>))}</div>
        <p className="mt-2 text-xs text-muted">Home content is prioritised by these choices.</p>
      </div>
    </div>
  )
}
function Keys() {
  const actions = useActions(); const { overrides, bind, reset } = useKeybindings()
  const [capturing, setCapturing] = useState<string | null>(null); const [pending, setPending] = useState<string[]>([])
  const conflicts = findConflicts(overrides); const conflictIds = new Set(conflicts.flatMap(([, ids]) => ids))
  const capture = (id: string, e: React.KeyboardEvent) => {
    e.preventDefault(); e.stopPropagation()
    if (e.key === 'Escape') { setCapturing(null); setPending([]); return }
    if (e.key === 'Enter' && pending.length) { bind(id, pending.join(' ')); setCapturing(null); setPending([]); return }
    const c = comboFromEvent(e.nativeEvent); if (!c) return
    const next = [...pending, c].slice(-2); setPending(next)
    if (/(ctrl|alt|meta)\+/.test(c)) { bind(id, c); setCapturing(null); setPending([]) }
  }
  return (
    <div>
      <div className="mb-3 flex items-center gap-2 text-xs text-muted"><span>Click a binding, press keys (up to a 2-key sequence), then <Kbd>Enter</Kbd>. <Kbd>Esc</Kbd> cancels.</span><button className="btn-ghost ml-auto" onClick={() => reset()}><RotateCcw size={13} /> Reset all</button></div>
      {conflicts.length > 0 && <p role="alert" className="mb-3 rounded-lg bg-rose-500/15 px-3 py-2 text-xs text-rose-300">⚠ Conflicts: {conflicts.map(([k, ids]) => `${prettyKeys(k)} → ${ids.length} actions`).join('; ')}</p>}
      <ul className="divide-y divide-line/30">
        {actions.map((a) => { const k = keysFor(a.id, overrides); return (
          <li key={a.id} className="flex items-center gap-3 py-1.5 text-sm">
            <span className="w-24 shrink-0 text-[10px] uppercase tracking-wider text-muted">{a.group}</span><span className="flex-1 truncate">{a.label}</span>
            <button onKeyDown={(e) => capturing === a.id && capture(a.id, e)} onClick={() => { setCapturing(a.id); setPending([]) }} onBlur={() => capturing === a.id && setCapturing(null)}
              className={cn('min-w-28 rounded-md border px-2 py-1 font-mono text-xs', conflictIds.has(a.id) ? 'border-rose-400 text-rose-300' : 'border-line/60', capturing === a.id && 'border-accent text-accent shadow-neon')}>
              {capturing === a.id ? (pending.length ? prettyKeys(pending.join(' ')) + '…' : 'press keys') : k ? prettyKeys(k) : '—'}
            </button>
            {overrides[a.id] !== undefined && <button className="icon-btn" aria-label={`Reset ${a.label}`} onClick={() => reset(a.id)}><RotateCcw size={13} /></button>}
          </li>) })}
      </ul>
    </div>
  )
}
function WidgetToggles() {
  const { presets, preset, toggleHidden, resetPreset } = useLayout(); const hidden = presets[preset].hidden
  return (
    <div>
      <div className="mb-3 flex items-center text-xs text-muted">Visible widgets for this preset<button className="btn-ghost ml-auto" onClick={resetPreset}><RotateCcw size={13} /> Reset preset layout</button></div>
      <div className="grid grid-cols-2 gap-2 md:grid-cols-3">{Object.entries(WIDGETS).map(([id, w]) => <label key={id} className="flex items-center gap-2 rounded-lg bg-fg/5 px-3 py-2 text-sm"><input type="checkbox" checked={!hidden.includes(id)} onChange={() => toggleHidden(id)} />{w.icon} {w.title}</label>)}</div>
    </div>
  )
}
function DataTab() {
  return (
    <div className="grid gap-3">
      <p className="text-sm text-muted">Everything (shortcuts, watchlist, backlog, notes, to-dos, layouts, settings, keybindings) lives in this browser’s localStorage.</p>
      <div className="flex gap-2">
        <button className="btn" onClick={exportAll}><Download size={14} /> Export JSON</button>
        <label className="btn cursor-pointer"><Upload size={14} /> Import JSON<input type="file" accept="application/json" className="sr-only" onChange={(e) => e.target.files?.[0] && importAll(e.target.files[0])} /></label>
        <button className="btn-ghost ml-auto text-rose-400" onClick={() => { if (confirm('Erase all LifeOS data?')) { Object.keys(localStorage).filter((k) => k.startsWith('lifeos-')).forEach((k) => localStorage.removeItem(k)); location.reload() } }}>Reset everything</button>
      </div>
      <p className="text-[11px] text-muted">This product uses the TMDB API but is not endorsed or certified by TMDB. Streaming availability by JustWatch.</p>
    </div>
  )
}
