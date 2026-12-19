import { useQuery } from '@tanstack/react-query'
import { Plus, Check, CalendarPlus, ExternalLink } from 'lucide-react'
import { useUI } from '../store/ui'
import { useData } from '../store/data'
import { useSettings } from '../store/settings'
import { tmdbApi, IMG, titleOf, dateOf } from '../lib/api'
import { downloadIcs } from '../lib/ics'
import { countdown, fmtDate } from '../lib/utils'
import { Modal, Skeleton } from './ui'

export function TrailerModal() {
  const t = useUI((s) => s.trailer); const set = useUI((s) => s.set)
  const region = useSettings((s) => s.region)
  const { watchlist, add, remove } = useData()
  const vids = useQuery({ queryKey: ['videos', t?.type, t?.media.id], queryFn: () => tmdbApi.videos(t!.type, t!.media.id), enabled: !!t, staleTime: 864e5 })
  const prov = useQuery({ queryKey: ['prov', t?.type, t?.media.id], queryFn: () => tmdbApi.itemProviders(t!.type, t!.media.id), enabled: !!t, staleTime: 6 * 36e5 })
  if (!t) return null
  const m = t.media; const title = titleOf(m); const date = dateOf(m)
  const yt = vids.data?.results.filter((v) => v.site === 'YouTube').sort((a, b) => +(b.type === 'Trailer') - +(a.type === 'Trailer') || +b.official - +a.official)[0]
  const lk = prov.data?.results?.[region]
  const inList = watchlist.some((w) => w.id === m.id)
  return (
    <Modal open onClose={() => set({ trailer: null })} title={title} wide>
      <div className="aspect-video overflow-hidden rounded-xl bg-black">
        {vids.isPending ? <Skeleton className="h-full w-full" /> : yt ? <iframe className="h-full w-full" src={`https://www.youtube-nocookie.com/embed/${yt.key}?autoplay=1&rel=0`} title={`${title} trailer`} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen /> : <div className="grid h-full place-items-center text-muted">No trailer yet</div>}
      </div>
      <div className="mt-4 flex flex-wrap items-start gap-4">
        {m.poster_path && <img src={IMG(m.poster_path, 'w185')} alt={`${title} poster`} className="hidden w-24 rounded-lg sm:block" />}
        <div className="min-w-0 flex-1">
          <p className="text-sm text-muted">{t.type === 'tv' ? 'Series' : 'Movie'} · {date ? fmtDate(date, { day: 'numeric', month: 'long', year: 'numeric' }) : 'TBA'} · ★ {m.vote_average?.toFixed(1)} {date && +new Date(date) > Date.now() && <span className="ml-1 text-accent">· {countdown(date)}</span>}</p>
          <p className="mt-2 text-sm leading-relaxed">{m.overview}</p>
          <div className="mt-3">
            <p className="label">Where to watch in {region}</p>
            {prov.isPending ? <Skeleton className="h-8 w-48" /> : lk?.flatrate?.length ? (
              <a href={lk.link} target="_blank" rel="noreferrer" className="flex flex-wrap gap-2">{lk.flatrate.map((p: any) => <img key={p.provider_id} src={IMG(p.logo_path, 'w92')} alt={p.provider_name} title={p.provider_name} className="h-9 w-9 rounded-lg" />)}</a>
            ) : <span className="rounded bg-fg/10 px-2 py-1 text-xs text-muted">Not on any LK platform yet</span>}
            <p className="mt-2 text-[10px] text-muted">Streaming data provided by JustWatch via TMDB.</p>
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <button className="btn" onClick={() => (inList ? remove('watchlist', m.id) : add('watchlist', { id: m.id, type: t.type, title, poster: m.poster_path, date, watched: false }))}>{inList ? <><Check size={14} /> In watchlist</> : <><Plus size={14} /> Watchlist</>}</button>
          {date && <button className="btn-ghost" onClick={() => downloadIcs([{ title: `${title} release`, date, url: `https://www.themoviedb.org/${t.type}/${m.id}` }], title)}><CalendarPlus size={14} /> Add to calendar</button>}
          <a className="btn-ghost" href={`https://www.themoviedb.org/${t.type}/${m.id}`} target="_blank" rel="noreferrer"><ExternalLink size={14} /> TMDB</a>
        </div>
      </div>
    </Modal>
  )
}
