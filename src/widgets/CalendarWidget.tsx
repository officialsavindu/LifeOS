import { useMemo, useState } from 'react'
import { useQueries } from '@tanstack/react-query'
import { CalendarPlus, Download } from 'lucide-react'
import { rawgApi, tmdbApi, western, titleOf, dateOf } from '../lib/api'
import { downloadIcs, type IcsEvent } from '../lib/ics'
import { useData } from '../store/data'
import { useUI } from '../store/ui'
import { Chips, SkeletonList, ErrorState } from '../components/ui'
import { cn, countdown, fmtDate, today } from '../lib/utils'

type Cat = 'Game' | 'Movie' | 'Series' | 'Custom'
type Ev = IcsEvent & { cat: Cat; key: string; onClick?: () => void }
const COLOR: Record<Cat, string> = { Game: 'bg-emerald-400', Movie: 'bg-accent', Series: 'bg-fuchsia-400', Custom: 'bg-amber-400' }
const H6 = 6 * 36e5

export function GeekCalendar() {
  const [cat, setCat] = useState<Cat | null>(null)
  const set = useUI((s) => s.set); const countdowns = useData((s) => s.countdowns)
  const [games, movies, series] = useQueries({ queries: [
    { queryKey: ['rawg-upcoming'], queryFn: rawgApi.upcoming, staleTime: H6 },
    { queryKey: ['tmdb-upcoming', null], queryFn: tmdbApi.upcoming, staleTime: H6 },
    { queryKey: ['tmdb-series', 'Premiering soon', null], queryFn: tmdbApi.upcomingSeries, staleTime: H6 },
  ] })
  const events = useMemo(() => {
    const ev: Ev[] = []
    games.data?.results.forEach((g) => ev.push({ key: 'g' + g.id, cat: 'Game', title: g.name, date: g.released, url: `https://rawg.io/games/${g.slug}` }))
    western(movies.data?.results ?? []).forEach((m) => ev.push({ key: 'm' + m.id, cat: 'Movie', title: titleOf(m), date: dateOf(m), url: `https://www.themoviedb.org/movie/${m.id}`, onClick: () => set({ trailer: { media: m, type: 'movie' } }) }))
    western(series.data?.results ?? []).forEach((m) => ev.push({ key: 's' + m.id, cat: 'Series', title: titleOf(m), date: dateOf(m), url: `https://www.themoviedb.org/tv/${m.id}`, onClick: () => set({ trailer: { media: m, type: 'tv' } }) }))
    countdowns.forEach((c) => ev.push({ key: 'c' + c.id, cat: 'Custom', title: c.label, date: c.target.slice(0, 10) }))
    return ev.filter((e) => e.date && e.date >= today() && (!cat || e.cat === cat)).sort((a, b) => a.date.localeCompare(b.date))
  }, [games.data, movies.data, series.data, countdowns, cat, set])
  const loading = games.isPending && movies.isPending && series.isPending
  const failed = [games, movies, series].find((q) => q.isError)
  let lastMonth = ''
  return (
    <>
      <div className="flex items-start gap-2"><Chips label="Category" options={['Game', 'Movie', 'Series', 'Custom'] as const} value={cat} onChange={setCat} /><button className="btn-ghost ml-auto shrink-0" onClick={() => downloadIcs(events.slice(0, 100), 'lifeos-geek-calendar')}><Download size={13} /> All .ics</button></div>
      {failed && <ErrorState error={failed.error} retry={() => [games, movies, series].forEach((q) => q.isError && q.refetch())} />}
      {loading ? <SkeletonList thumb={false} /> : (
        <ol className="relative space-y-1 border-l border-line/50 pl-4">
          {events.map((e) => {
            const month = fmtDate(e.date, { month: 'long', year: 'numeric' }); const head = month !== lastMonth ? (lastMonth = month) : null
            return (
              <li key={e.key}>
                {head && <p className="-ml-4 mb-1 mt-3 pl-4 font-display text-[10px] font-bold uppercase tracking-widest text-muted">{head}</p>}
                <div className="group relative flex items-center gap-3 rounded-lg py-1 pr-1 hover:bg-fg/5">
                  <span className={cn('absolute -left-[21px] h-2.5 w-2.5 rounded-full ring-4 ring-bg', COLOR[e.cat])} aria-hidden />
                  <span className="w-12 shrink-0 text-xs font-bold tabular-nums">{fmtDate(e.date)}</span>
                  <button className="min-w-0 flex-1 truncate text-left text-sm hover:text-accent" onClick={e.onClick ?? (() => e.url && window.open(e.url, '_blank'))}>{e.title}</button>
                  <span className="shrink-0 text-[10px] text-muted">{e.cat} · {countdown(e.date)}</span>
                  <button className="icon-btn opacity-0 group-hover:opacity-100 focus:opacity-100" aria-label={`Add ${e.title} to calendar`} onClick={() => downloadIcs([{ title: `${e.title} (${e.cat})`, date: e.date, url: e.url }], e.title)}><CalendarPlus size={13} /></button>
                </div>
              </li>
            )
          })}
        </ol>
      )}
    </>
  )
}
