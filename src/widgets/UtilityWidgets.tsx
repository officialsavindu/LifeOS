import { useEffect, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { marked } from 'marked'
import { Search, Trash2, Plus, ArrowLeftRight, RefreshCw } from 'lucide-react'
import { weatherApi, ratesApi, newsApi } from '../lib/api'
import { useSettings } from '../store/settings'
import { useData, newId } from '../store/data'
import { Q, SkeletonList } from '../components/ui'
import { NewsList } from './GamingWidgets'
import { useNow } from '../components/Header'
import { cn } from '../lib/utils'

const WMO: Record<number, [string, string]> = { 0: ['☀️', 'Clear'], 1: ['🌤️', 'Mostly clear'], 2: ['⛅', 'Partly cloudy'], 3: ['☁️', 'Overcast'], 45: ['🌫️', 'Fog'], 48: ['🌫️', 'Fog'], 51: ['🌦️', 'Drizzle'], 53: ['🌦️', 'Drizzle'], 55: ['🌧️', 'Drizzle'], 61: ['🌧️', 'Rain'], 63: ['🌧️', 'Rain'], 65: ['🌧️', 'Heavy rain'], 80: ['🌦️', 'Showers'], 81: ['🌧️', 'Showers'], 82: ['⛈️', 'Violent showers'], 95: ['⛈️', 'Thunderstorm'], 96: ['⛈️', 'Thunderstorm'], 99: ['⛈️', 'Thunderstorm'] }
const wmo = (c: number) => WMO[c] ?? ['🌡️', '—']

export function Weather() {
  const { city, set } = useSettings(); const [search, setSearch] = useState(''); const [editing, setEditing] = useState(false)
  const q = useQuery({ queryKey: ['weather', city.lat, city.lon], queryFn: () => weatherApi.forecast(city.lat, city.lon), staleTime: 30 * 6e4 })
  const geo = useQuery({ queryKey: ['geo', search], queryFn: () => weatherApi.geocode(search), enabled: search.length > 2 })
  return (
    <>
      {editing ? (
        <div className="mb-3"><div className="flex items-center gap-2"><Search size={14} className="text-muted" /><input autoFocus className="input" aria-label="Search city" placeholder="Search city…" value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => e.key === 'Escape' && setEditing(false)} /></div>
          <ul className="mt-1">{geo.data?.results?.map((r) => <li key={`${r.latitude}${r.longitude}`}><button className="w-full rounded px-2 py-1 text-left text-sm hover:bg-accent/10" onClick={() => { set({ city: { name: r.name, lat: r.latitude, lon: r.longitude } }); setEditing(false); setSearch('') }}>{r.name}, {r.admin1 ? `${r.admin1}, ` : ''}{r.country}</button></li>)}</ul></div>
      ) : null}
      <Q q={q} skeleton={<SkeletonList rows={3} thumb={false} />}>{(d) => (
        <div>
          <div className="flex items-center gap-4">
            <span className="text-5xl" aria-hidden>{wmo(d.current.weather_code)[0]}</span>
            <div><p className="font-display text-4xl font-bold">{Math.round(d.current.temperature_2m)}°</p><p className="text-xs text-muted">{wmo(d.current.weather_code)[1]} · feels {Math.round(d.current.apparent_temperature)}°</p></div>
            <div className="ml-auto text-right"><button className="text-sm font-semibold hover:text-accent" onClick={() => setEditing((e) => !e)}>{city.name} ✎</button><p className="text-[11px] text-muted">💧{d.current.relative_humidity_2m}% · 💨{Math.round(d.current.wind_speed_10m)} km/h</p></div>
          </div>
          <ul className="mt-4 grid grid-cols-5 gap-2 text-center">{d.daily.time.slice(1, 6).map((t: string, i: number) => (
            <li key={t} className="rounded-xl bg-fg/5 py-2"><p className="text-[11px] text-muted">{new Date(t).toLocaleDateString('en-GB', { weekday: 'short' })}</p><p className="text-xl" title={wmo(d.daily.weather_code[i + 1])[1]}>{wmo(d.daily.weather_code[i + 1])[0]}</p><p className="text-xs font-semibold">{Math.round(d.daily.temperature_2m_max[i + 1])}° <span className="text-muted">{Math.round(d.daily.temperature_2m_min[i + 1])}°</span></p><p className="text-[10px] text-sky-300">{d.daily.precipitation_probability_max[i + 1]}%</p></li>
          ))}</ul>
        </div>
      )}</Q>
    </>
  )
}

export function Currency() {
  const { currencies } = useSettings()
  const q = useQuery({ queryKey: ['rates'], queryFn: ratesApi, staleTime: 36e5 })
  const [amt, setAmt] = useState('100'); const [from, setFrom] = useState('USD'); const [toLkr, setToLkr] = useState(true)
  return <Q q={q} skeleton={<SkeletonList rows={4} thumb={false} />}>{(d) => {
    const r = d.rates; const lkrPer = (c: string) => r.LKR / r[c]
    const n = parseFloat(amt) || 0; const result = toLkr ? n * lkrPer(from) : n / lkrPer(from)
    return (
      <div>
        <ul className="grid grid-cols-2 gap-2">{currencies.filter((c) => r[c]).map((c) => <li key={c} className="rounded-lg bg-fg/5 px-3 py-2"><p className="text-[11px] text-muted">1 {c}</p><p className="font-display text-sm font-bold">Rs {lkrPer(c).toFixed(2)}</p></li>)}</ul>
        <div className="mt-3 flex items-center gap-2">
          <input aria-label="Amount" inputMode="decimal" className="input w-24" value={amt} onChange={(e) => setAmt(e.target.value)} />
          <select aria-label="Currency" className="input w-24" value={from} onChange={(e) => setFrom(e.target.value)}>{Object.keys(r).filter((c) => c !== 'LKR').sort().map((c) => <option key={c}>{c}</option>)}</select>
          <button className="icon-btn" aria-label="Swap direction" onClick={() => setToLkr((t) => !t)}><ArrowLeftRight size={14} /></button>
        </div>
        <p className="mt-2 font-display text-lg font-bold text-accent" aria-live="polite">{toLkr ? `${n} ${from} = Rs ${result.toLocaleString('en-LK', { maximumFractionDigits: 2 })}` : `Rs ${n} = ${result.toFixed(2)} ${from}`}</p>
        <p className="text-[10px] text-muted">Rates by open.er-api.com · {d.time_last_update_utc}</p>
      </div>
    )
  }}</Q>
}

export function WorldClock() {
  const now = useNow(); const zones = useSettings((s) => s.zones)
  const all = ['Asia/Colombo', ...zones.slice(0, 3)]
  return (
    <ul className="grid grid-cols-2 gap-2">{all.map((z, i) => {
      let t = '—', d = ''; try { t = now.toLocaleTimeString('en-GB', { timeZone: z, hour: '2-digit', minute: '2-digit' }); d = now.toLocaleDateString('en-GB', { timeZone: z, weekday: 'short' }) } catch { t = 'Invalid zone' }
      return <li key={z} className={cn('rounded-xl p-3', i === 0 ? 'bg-accent/10 ring-1 ring-accent/40' : 'bg-fg/5')}><p className="truncate text-[11px] text-muted">{z.split('/').pop()?.replace(/_/g, ' ')} · {d}</p><p className="font-display text-2xl font-bold tabular-nums">{t}</p></li>
    })}</ul>
  )
}

export function TechNews() {
  const q = useQuery({ queryKey: ['tech-news'], queryFn: newsApi.tech, staleTime: 15 * 6e4 })
  return <Q q={q}>{(d) => <NewsList items={d.items} />}</Q>
}

export function Bookmarks() {
  const { bookmarks, add, remove } = useData(); const [t, setT] = useState(''); const [u, setU] = useState('')
  return (
    <>
      <form className="mb-3 grid grid-cols-[1fr_1fr_auto] gap-2" onSubmit={(e) => { e.preventDefault(); if (!u) return; const url = u.startsWith('http') ? u : `https://${u}`; add('bookmarks', { id: newId(), title: t || new URL(url).hostname, url }); setT(''); setU('') }}>
        <input className="input" aria-label="Title" placeholder="Title" value={t} onChange={(e) => setT(e.target.value)} /><input className="input" aria-label="URL" placeholder="URL" value={u} onChange={(e) => setU(e.target.value)} /><button className="btn" aria-label="Add bookmark"><Plus size={14} /></button>
      </form>
      <ul className="space-y-1">{bookmarks.map((b) => <li key={b.id} className="group flex items-center gap-2 rounded-lg px-1 hover:bg-fg/5"><img src={`https://www.google.com/s2/favicons?domain=${new URL(b.url).hostname}&sz=32`} alt="" className="h-4 w-4" /><a className="flex-1 truncate py-1 text-sm hover:text-accent" href={b.url} target="_blank" rel="noreferrer">{b.title}</a><button className="icon-btn opacity-0 group-hover:opacity-100 focus:opacity-100" aria-label={`Delete ${b.title}`} onClick={() => remove('bookmarks', b.id)}><Trash2 size={13} /></button></li>)}</ul>
    </>
  )
}

export function Notes() {
  const { notes, add, upsert, remove } = useData(); const [sel, setSel] = useState(notes[0]?.id); const [edit, setEdit] = useState(false)
  const n = notes.find((x) => x.id === sel) ?? notes[0]
  const html = useMemo(() => (n ? (marked.parse(n.text, { async: false }) as string).replace(/<script/gi, '&lt;script').replace(/ on\w+=/gi, ' data-x=') : ''), [n?.text])
  return (
    <div className="flex h-full gap-3">
      <ul className="w-28 shrink-0 space-y-1 overflow-y-auto border-r border-line/40 pr-2">
        <li><button className="btn w-full justify-center" onClick={() => { const id = newId(); add('notes', { id, text: '# New note\n', updated: Date.now() }); setSel(id); setEdit(true) }}><Plus size={13} /> New</button></li>
        {notes.map((x) => <li key={x.id}><button onClick={() => { setSel(x.id); setEdit(false) }} className={cn('w-full truncate rounded px-2 py-1 text-left text-xs', x.id === n?.id ? 'bg-accent/15 text-accent' : 'hover:bg-fg/5')}>{x.text.split('\n')[0].replace(/^#+\s*/, '') || 'Untitled'}</button></li>)}
      </ul>
      {n ? <div className="flex min-w-0 flex-1 flex-col">
        <div className="mb-2 flex gap-1"><button className={cn('chip', !edit && 'chip-on')} onClick={() => setEdit(false)}>Preview</button><button className={cn('chip', edit && 'chip-on')} onClick={() => setEdit(true)}>Edit</button><button className="icon-btn ml-auto" aria-label="Delete note" onClick={() => remove('notes', n.id)}><Trash2 size={13} /></button></div>
        {edit ? <textarea aria-label="Note markdown" className="input flex-1 resize-none font-mono text-xs" value={n.text} onChange={(e) => upsert('notes', n.id, { text: e.target.value, updated: Date.now() })} />
          : <div className="prose-sm max-w-none flex-1 overflow-y-auto text-sm [&_a]:text-accent [&_code]:rounded [&_code]:bg-fg/10 [&_code]:px-1 [&_h1]:mb-2 [&_h1]:font-display [&_h1]:text-lg [&_h2]:font-bold [&_li]:ml-4 [&_ul]:list-disc" onDoubleClick={() => setEdit(true)} dangerouslySetInnerHTML={{ __html: html }} />}
      </div> : <p className="text-sm text-muted">No notes.</p>}
    </div>
  )
}

const QUOTES = [
  ['War. War never changes.', 'Fallout'], ['It’s dangerous to go alone! Take this.', 'The Legend of Zelda'], ['Would you kindly?', 'BioShock'], ['The cake is a lie.', 'Portal'],
  ['Stay awhile and listen.', 'Diablo II'], ['Do. Or do not. There is no try.', 'The Empire Strikes Back'], ['I’ll be back.', 'The Terminator'], ['Why so serious?', 'The Dark Knight'],
  ['Wake up, Samurai. We have a city to burn.', 'Cyberpunk 2077'], ['Endure and survive.', 'The Last of Us'], ['Rise and shine, Mister Freeman.', 'Half-Life 2'], ['I am Iron Man.', 'Iron Man'],
  ['Nothing is true, everything is permitted.', 'Assassin’s Creed'], ['Get over here!', 'Mortal Kombat'], ['Winter is coming.', 'Game of Thrones'], ['The night is dark and full of terrors.', 'Game of Thrones'],
]
const PICKS = [['Hades', 'game'], ['Outer Wilds', 'game'], ['Disco Elysium', 'game'], ['Hollow Knight', 'game'], ['Blade Runner 2049', 'movie'], ['Arrival', 'movie'], ['Mad Max: Fury Road', 'movie'], ['Edge of Tomorrow', 'movie'], ['Celeste', 'game'], ['Interstellar', 'movie']]
export function Inspiration() {
  const day = Math.floor(Date.now() / 864e5); const [off, setOff] = useState(0)
  const [q, src] = QUOTES[(day + off) % QUOTES.length]; const [pick, kind] = PICKS[day % PICKS.length]
  useEffect(() => setOff(0), [day])
  return (
    <div className="flex h-full flex-col">
      <blockquote className="flex-1"><p className="font-display text-lg leading-snug">“{q}”</p><footer className="mt-1 text-xs text-accent">— {src}</footer></blockquote>
      <div className="mt-3 flex items-center gap-2 border-t border-line/40 pt-2 text-xs"><span className="text-muted">{kind === 'game' ? '🎮 Game' : '🎬 Movie'} of the day:</span><a className="font-semibold hover:text-accent" target="_blank" rel="noreferrer" href={kind === 'game' ? `https://store.steampowered.com/search/?term=${encodeURIComponent(pick)}` : `https://www.themoviedb.org/search?query=${encodeURIComponent(pick)}`}>{pick}</a><button className="icon-btn ml-auto" aria-label="Another quote" onClick={() => setOff((o) => o + 1)}><RefreshCw size={13} /></button></div>
    </div>
  )
}
