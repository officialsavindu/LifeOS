import { useEffect, useMemo, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Search, Clock, Film, Gamepad2, Link2 } from 'lucide-react'
import { ENGINES, useSettings } from '../store/settings'
import { useData } from '../store/data'
import { useShortcuts } from '../store/shortcuts'
import { useUI } from '../store/ui'
import { matchShortcuts, parseQuery, runSearch } from '../lib/search'
import { tmdbApi, rawgApi, titleOf, western, IMG, type Media } from '../lib/api'
import { launch } from '../lib/open'
import { useHotAction } from '../lib/hotkeys'
import { cn, favicon } from '../lib/utils'
import { Kbd } from './ui'

function useDebounced<T>(v: T, ms = 300) { const [d, setD] = useState(v); useEffect(() => { const t = setTimeout(() => setD(v), ms); return () => clearTimeout(t) }, [v, ms]); return d }

type Sug = { key: string; label: string; sub?: string; icon: React.ReactNode; run: () => void }
export function SearchBar() {
  const [q, setQ] = useState(''); const [open, setOpen] = useState(false); const [idx, setIdx] = useState(0); const [tmdbMode, setTmdbMode] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const engine = useSettings((s) => s.engine); const history = useData((s) => s.searchHistory); const track = useShortcuts((s) => s.track)
  const setUI = useUI((s) => s.set)
  useHotAction({ id: 'search.focus', label: 'Focus search bar', group: 'General', defaultKeys: '/', run: () => input.current?.focus() })

  const parsed = parseQuery(q); const dq = useDebounced(parsed.text.trim())
  const wantsTitles = dq.length >= 3 && ['tmdb', 'steam', 'g', 'imdb', 'hltb', engine].includes(parsed.engine)
  const tm = useQuery({ queryKey: ['sug-tmdb', dq], queryFn: () => tmdbApi.search(dq), enabled: wantsTitles, staleTime: 3600_000 })
  const rg = useQuery({ queryKey: ['sug-rawg', dq], queryFn: () => rawgApi.search(dq), enabled: wantsTitles && parsed.engine !== 'tmdb', staleTime: 3600_000 })
  const tmdbResults = useQuery({ queryKey: ['tmdb-search', tmdbMode], queryFn: () => tmdbApi.search(tmdbMode), enabled: !!tmdbMode })

  const sugs: Sug[] = useMemo(() => {
    const out: Sug[] = []
    matchShortcuts(q).forEach((s) => out.push({ key: 's' + s.id, label: s.name, sub: s.url, icon: <img src={favicon(s.url)} alt="" className="h-4 w-4" />, run: () => { track(s.id); launch(s.url, s.appUrl) } }))
    history.filter((h) => q && h.toLowerCase().includes(q.toLowerCase()) && h !== q).slice(0, 3).forEach((h) => out.push({ key: 'h' + h, label: h, icon: <Clock size={14} />, run: () => { setQ(h); runSearch(h) } }))
    western(((tm.data?.results ?? []) as Media[]).filter((m) => m.media_type !== ('person' as any))).slice(0, 4).forEach((m) => out.push({ key: 't' + m.id, label: titleOf(m), sub: `${m.media_type === 'tv' ? 'Series' : 'Movie'} · TMDB`, icon: <Film size={14} />, run: () => setUI({ trailer: { media: m, type: m.media_type === 'tv' ? 'tv' : 'movie' } }) }))
    ;(rg.data?.results ?? []).slice(0, 3).forEach((g) => out.push({ key: 'g' + g.id, label: g.name, sub: 'Game · search Steam', icon: <Gamepad2 size={14} />, run: () => runSearch(`steam ${g.name}`) }))
    return out
  }, [q, history, tm.data, rg.data, track, setUI])

  const submit = () => {
    if (runSearch(q) === 'tmdb') setTmdbMode(parsed.text); else { setQ(''); setOpen(false) }
  }
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setIdx((i) => Math.min(i + 1, sugs.length - 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setIdx((i) => Math.max(i - 1, -1)) }
    else if (e.key === 'Enter') { e.preventDefault(); if (idx >= 0 && sugs[idx]) { sugs[idx].run(); setOpen(false) } else submit() }
    else if (e.key === 'Escape') { setOpen(false); setTmdbMode(''); input.current?.blur() }
    else if (e.key === '>' && !q) { e.preventDefault(); setUI({ palette: { mode: 'command' } }) }
  }
  const eng = ENGINES[parsed.engine]
  return (
    <div className="relative mx-auto w-full max-w-3xl">
      <div className="glass flex items-center gap-3 rounded-2xl px-5 py-3.5 focus-within:shadow-neon">
        <Search className="text-accent" size={20} aria-hidden />
        <input ref={input} value={q} onChange={(e) => { setQ(e.target.value); setOpen(true); setIdx(-1); setTmdbMode('') }} onFocus={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 150)} onKeyDown={onKey}
          aria-label="Search the web or your shortcuts" role="combobox" aria-expanded={open && sugs.length > 0} aria-controls="search-sugs" aria-activedescendant={idx >= 0 ? `sug-${idx}` : undefined}
          placeholder="Search or type yt, r, gh, steam, imdb, tmdb, wiki, hltb, amz…" className="min-w-0 flex-1 bg-transparent text-lg outline-none placeholder:text-muted/60" />
        <span className="hidden shrink-0 rounded-md bg-accent/10 px-2 py-0.5 text-[11px] font-semibold text-accent sm:inline">{eng?.name}</span>
        <span className="hidden gap-1 md:flex"><Kbd>/</Kbd><Kbd>Ctrl K</Kbd></span>
      </div>
      {open && sugs.length > 0 && !tmdbMode && (
        <ul id="search-sugs" role="listbox" className="glass-strong absolute inset-x-0 top-full z-40 mt-2 overflow-hidden rounded-xl py-1">
          {sugs.map((s, i) => <li id={`sug-${i}`} role="option" aria-selected={i === idx} key={s.key} onMouseDown={(e) => { e.preventDefault(); s.run(); setOpen(false) }} className={cn('flex cursor-pointer items-center gap-3 px-4 py-2 text-sm', i === idx ? 'bg-accent/15 text-accent' : 'hover:bg-fg/5')}><span className="text-muted">{s.icon}</span><span className="truncate">{s.label}</span>{s.sub && <span className="ml-auto truncate text-xs text-muted">{s.sub}</span>}</li>)}
        </ul>
      )}
      {tmdbMode && (
        <div className="glass-strong absolute inset-x-0 top-full z-40 mt-2 max-h-[60vh] overflow-y-auto rounded-xl p-4">
          <p className="label">TMDB results for “{tmdbMode}”</p>
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
            {western((tmdbResults.data?.results ?? []) as Media[]).slice(0, 15).map((m) => (
              <button key={m.id} className="text-left" onClick={() => { setUI({ trailer: { media: m, type: m.media_type === 'tv' ? 'tv' : 'movie' } }); setTmdbMode('') }}>
                {m.poster_path ? <img loading="lazy" src={IMG(m.poster_path, 'w185')} alt={`${titleOf(m)} poster`} className="aspect-[2/3] w-full rounded-lg object-cover" /> : <div className="grid aspect-[2/3] place-items-center rounded-lg bg-fg/5 text-xs text-muted"><Link2 /></div>}
                <p className="mt-1 truncate text-xs">{titleOf(m)}</p>
              </button>
            ))}
          </div>
          {tmdbResults.isPending && <p className="text-sm text-muted">Searching…</p>}
        </div>
      )}
    </div>
  )
}
