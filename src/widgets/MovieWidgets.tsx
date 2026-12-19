import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ExternalLink, Trash2, Eye, EyeOff, Clapperboard } from 'lucide-react'
import { tmdbApi, western, GENRES, IMG, type GenreKey, type Media, dateOf } from '../lib/api'
import { useSettings } from '../store/settings'
import { useData } from '../store/data'
import { Q, Chips, Tabs, SkeletonPosters } from '../components/ui'
import { PosterRow } from './shared'
import { addDays, cn, countdown, fmtDate, today } from '../lib/utils'
import { downloadIcs } from '../lib/ics'

const H6 = 6 * 36e5
const GENRE_KEYS = Object.keys(GENRES) as GenreKey[]
const byRating = (min: number) => (m: Media) => (m.vote_average ?? 0) >= min
/** Sort so favourite genres float to the top (home is prioritised by preferences). */
function usePrioritise() {
  const fav = useSettings((s) => s.genres)
  const ids = fav.flatMap((g) => (GENRES as any)[g]?.ids ?? [])
  return (list: Media[]) => [...list].sort((a, b) => +b.genre_ids?.some((g) => ids.includes(g)) - +a.genre_ids?.some((g) => ids.includes(g)))
}
function Filters({ genre, setGenre, type, setType, rating, setRating }: any) {
  return (
    <>
      <Chips label="Genre" options={GENRE_KEYS} value={genre} onChange={setGenre} />
      <div className="mb-3 flex items-center gap-3 text-xs">
        {setType && <div role="group" aria-label="Type" className="flex gap-1">{(['Movie', 'Series'] as const).map((t) => <button key={t} className={cn('chip', type === t && 'chip-on')} aria-pressed={type === t} onClick={() => setType(t)}>{t}</button>)}</div>}
        <label className="ml-auto flex items-center gap-2 text-muted">Min ★ <input type="range" min={0} max={9} step={0.5} value={rating} onChange={(e) => setRating(+e.target.value)} className="w-24 accent-[rgb(var(--accent))]" aria-label="Minimum rating" /> <b className="w-6 text-fg">{rating}</b></label>
      </div>
    </>
  )
}

export function PopularMovies() {
  const [tab, setTab] = useState<'Popular' | 'Trending' | 'Now Playing'>('Popular')
  const [genre, setGenre] = useState<GenreKey | null>(null); const [type, setType] = useState<'Movie' | 'Series'>('Movie'); const [rating, setRating] = useState(0)
  const prio = usePrioritise()
  const kind = type === 'Movie' ? 'movie' : 'tv'
  const q = useQuery({
    queryKey: ['tmdb-home', tab, genre, kind], staleTime: H6,
    queryFn: () => genre ? tmdbApi.discover(kind, { ...(GENRES[genre] as any)[kind], 'vote_count.gte': 50 })
      : kind === 'tv' ? tmdbApi.discover('tv', { 'vote_count.gte': 100 })
      : tab === 'Popular' ? tmdbApi.popular() : tab === 'Trending' ? tmdbApi.trending() : tmdbApi.nowPlaying(),
  })
  return (
    <>
      <Tabs tabs={['Popular', 'Trending', 'Now Playing'] as const} value={tab} onChange={setTab} />
      <Filters {...{ genre, setGenre, type, setType, rating, setRating }} />
      <Q q={q} skeleton={<SkeletonPosters />}>{(d) => <PosterRow type={tab === 'Trending' && !genre && kind === 'movie' ? undefined : kind} items={prio(western(d.results).filter(byRating(rating)))} />}</Q>
    </>
  )
}

export function UpcomingMovies() {
  const [genre, setGenre] = useState<GenreKey | null>(null); const [rating, setRating] = useState(0)
  const q = useQuery({ queryKey: ['tmdb-upcoming', genre], staleTime: H6, queryFn: () => (genre ? tmdbApi.discover('movie', { ...GENRES[genre].movie, 'primary_release_date.gte': today(), 'primary_release_date.lte': addDays(180), sort_by: 'popularity.desc' }) : tmdbApi.upcoming()) })
  return (
    <>
      <Filters {...{ genre, setGenre, rating, setRating }} />
      <Q q={q} skeleton={<SkeletonPosters />}>{(d) => {
        const items = western(d.results).filter((m) => dateOf(m) >= today()).filter(byRating(rating)).sort((a, b) => dateOf(a).localeCompare(dateOf(b)))
        return <PosterRow type="movie" countdown items={items} />
      }}</Q>
    </>
  )
}

export function Series() {
  const [tab, setTab] = useState<'Returning now' | 'Premiering soon'>('Returning now'); const [genre, setGenre] = useState<GenreKey | null>(null); const [rating, setRating] = useState(0)
  const q = useQuery({ queryKey: ['tmdb-series', tab, genre], staleTime: H6, queryFn: () => tab === 'Returning now' ? (genre ? tmdbApi.discover('tv', { ...GENRES[genre].tv, 'air_date.gte': today(), 'air_date.lte': addDays(7) }) : tmdbApi.onTheAir()) : tmdbApi.discover('tv', { ...(genre ? GENRES[genre].tv : {}), 'first_air_date.gte': today(), 'first_air_date.lte': addDays(120) }) })
  return (
    <>
      <Tabs tabs={['Returning now', 'Premiering soon'] as const} value={tab} onChange={setTab} />
      <Filters {...{ genre, setGenre, rating, setRating }} />
      <Q q={q} skeleton={<SkeletonPosters />}>{(d) => <PosterRow type="tv" countdown={tab === 'Premiering soon'} items={western(d.results).filter(byRating(rating))} />}</Q>
    </>
  )
}

export function Streaming() {
  const { services, set } = useSettings()
  const [tab, setTab] = useState<'Recently added' | 'Popular'>('Recently added')
  const [only, setOnly] = useState<number | null>(null)
  const prov = useQuery({ queryKey: ['providers'], queryFn: tmdbApi.providers, staleTime: 864e5 })
  const ids = only ? String(only) : (services.length ? services : [8, 119, 337, 350, 1899]).join('|')
  const q = useQuery({ queryKey: ['lk-stream', ids, tab], staleTime: H6, queryFn: () => tmdbApi.lkStreaming(ids, tab === 'Popular' ? 'popularity.desc' : 'primary_release_date.desc') })
  const top = useMemo(() => (prov.data?.results ?? []).sort((a, b) => a.display_priority - b.display_priority).slice(0, 12), [prov.data])
  return (
    <>
      <Tabs tabs={['Recently added', 'Popular'] as const} value={tab} onChange={setTab} />
      <div className="mb-3 flex flex-wrap gap-2">
        {top.map((p) => (
          <button key={p.provider_id} title={p.provider_name} aria-pressed={only === p.provider_id} onClick={() => setOnly(only === p.provider_id ? null : p.provider_id)} onDoubleClick={() => set({ services: services.includes(p.provider_id) ? services.filter((s) => s !== p.provider_id) : [...services, p.provider_id] })}
            className={cn('relative rounded-lg transition', only === p.provider_id ? 'ring-2 ring-accent' : !services.includes(p.provider_id) && 'opacity-40 grayscale')}>
            {p.logo_path ? <img src={IMG(p.logo_path, 'w92')} alt={p.provider_name} className="h-8 w-8 rounded-lg" loading="lazy" /> : <span className="block rounded-lg bg-fg/10 px-2 py-1 text-[10px]">{p.provider_name}</span>}
          </button>
        ))}
      </div>
      <Q q={q} skeleton={<SkeletonPosters />}>{(d) => <PosterRow type="movie" items={western(d.results)} />}</Q>
      <p className="mt-1 text-[10px] text-muted">Click a logo to filter, double-click to mark as owned. Availability for Sri Lanka (LK) provided by <a className="underline" href="https://www.justwatch.com/lk" target="_blank" rel="noreferrer">JustWatch</a> via TMDB. Open a title to see where it streams or the “Not on any LK platform yet” label.</p>
    </>
  )
}

const CINEMAS = [
  { name: 'Scope Cinemas', url: 'https://www.scopecinemas.com', note: 'Colombo City Centre, Havelock City, CCC' },
  { name: 'PVR Cinemas', url: 'https://www.pvrcinemas.lk', note: 'One Galle Face' },
  { name: 'Savoy Cinemas', url: 'https://www.savoy.lk', note: 'Wellawatte & more' },
]
export function Cinemas() {
  const now = useQuery({ queryKey: ['tmdb-home', 'Now Playing', null, 'movie'], queryFn: tmdbApi.nowPlaying, staleTime: H6 })
  const { watchlist, upsert } = useData()
  const showing = watchlist.filter((w) => w.inCinemas)
  return (
    <div className="space-y-3">
      <div className="grid gap-2">{CINEMAS.map((c) => <a key={c.name} href={c.url} target="_blank" rel="noreferrer" className="flex items-center gap-3 rounded-xl bg-fg/5 px-3 py-2 transition hover:bg-accent/10 hover:shadow-neon"><Clapperboard size={18} className="text-accent" /><div><p className="text-sm font-semibold">{c.name}</p><p className="text-[11px] text-muted">{c.note}</p></div><span className="ml-auto flex items-center gap-1 text-xs text-accent">Book <ExternalLink size={12} /></span></a>)}</div>
      <p className="text-[10px] text-muted">No official cinema API — links open the booking sites. Mark titles as “Showing at cinemas” from your watchlist.</p>
      {showing.length > 0 && <div><p className="label">You marked as showing</p><ul className="space-y-1 text-sm">{showing.map((w) => <li key={w.id} className="flex items-center gap-2">🎟️ {w.title}<button className="ml-auto text-xs text-muted hover:text-fg" onClick={() => upsert('watchlist', w.id, { inCinemas: false })}>unmark</button></li>)}</ul></div>}
      <Q q={now} skeleton={<SkeletonPosters n={3} />}>{(d) => <><p className="label">Now playing internationally</p><PosterRow type="movie" items={western(d.results).slice(0, 10)} /></>}</Q>
    </div>
  )
}

export function Watchlist() {
  const { watchlist, upsert, remove } = useData()
  const [filter, setFilter] = useState<'To watch' | 'Watched' | 'All'>('To watch')
  const week = watchlist.filter((w) => w.date && w.date >= today() && w.date <= addDays(7))
  const list = watchlist.filter((w) => (filter === 'All' ? true : filter === 'Watched' ? w.watched : !w.watched))
  return (
    <>
      {week.length > 0 && (
        <div className="mb-3 rounded-xl border border-accent/40 bg-accent/10 p-2">
          <p className="label text-accent">Releasing this week</p>
          <div className="flex gap-2 overflow-x-auto">{week.map((w) => <span key={w.id} className="shrink-0 rounded-lg bg-bg/60 px-2 py-1 text-xs">{w.title} · <b className="text-accent">{countdown(w.date)}</b></span>)}</div>
        </div>
      )}
      <Tabs tabs={['To watch', 'Watched', 'All'] as const} value={filter} onChange={setFilter} />
      {!list.length && <p className="py-6 text-center text-sm text-muted">Hover a poster and hit + to add titles.</p>}
      <ul className="space-y-2">
        {list.map((w) => (
          <li key={w.id} className="flex items-center gap-3 rounded-lg p-1 hover:bg-fg/5">
            {w.poster ? <img src={IMG(w.poster, 'w92')} alt="" className="h-14 w-10 rounded object-cover" loading="lazy" /> : <div className="h-14 w-10 rounded bg-fg/10" />}
            <div className="min-w-0 flex-1"><p className={cn('truncate text-sm font-semibold', w.watched && 'text-muted line-through')}>{w.title}</p><p className="text-[11px] text-muted">{w.type === 'tv' ? 'Series' : 'Movie'} · {w.date ? fmtDate(w.date) : 'TBA'}{w.inCinemas && ' · 🎟️ in cinemas'}</p></div>
            <button className="icon-btn" title="Showing at cinemas" aria-pressed={!!w.inCinemas} onClick={() => upsert('watchlist', w.id, { inCinemas: !w.inCinemas })}>🎟️</button>
            {w.date > today() && <button className="icon-btn" aria-label="Add to calendar" onClick={() => downloadIcs([{ title: w.title, date: w.date }], w.title)}>📅</button>}
            <button className="icon-btn" aria-label={w.watched ? 'Mark unwatched' : 'Mark watched'} onClick={() => upsert('watchlist', w.id, { watched: !w.watched })}>{w.watched ? <EyeOff size={14} /> : <Eye size={14} />}</button>
            <button className="icon-btn" aria-label="Remove" onClick={() => remove('watchlist', w.id)}><Trash2 size={14} /></button>
          </li>
        ))}
      </ul>
    </>
  )
}
