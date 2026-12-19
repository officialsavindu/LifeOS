import { Play, Plus, Check } from 'lucide-react'
import { IMG, titleOf, dateOf, type Media } from '../lib/api'
import { useUI } from '../store/ui'
import { useData } from '../store/data'
import { countdown, fmtDate } from '../lib/utils'

export function Poster({ m, type, showCountdown }: { m: Media; type: 'movie' | 'tv'; showCountdown?: boolean }) {
  const set = useUI((s) => s.set); const { watchlist, add, remove } = useData()
  const title = titleOf(m); const date = dateOf(m); const inList = watchlist.some((w) => w.id === m.id)
  return (
    <div className="poster group">
      <button className="block w-full text-left" onClick={() => set({ trailer: { media: m, type } })} aria-label={`${title} — play trailer and details`}>
        {m.poster_path ? <img src={IMG(m.poster_path, 'w185')} srcSet={`${IMG(m.poster_path, 'w185')} 1x, ${IMG(m.poster_path, 'w342')} 2x`} alt={`${title} poster`} loading="lazy" className="aspect-[2/3] w-full object-cover" />
          : <div className="grid aspect-[2/3] w-full place-items-center bg-gradient-to-br from-accent/30 to-accent2/20 p-2 text-center font-display text-xs font-bold">{title}</div>}
        <span className="absolute inset-0 grid place-items-center bg-black/50 opacity-0 transition group-hover:opacity-100 group-focus-within:opacity-100"><Play className="text-accent" /></span>
        <span className="absolute left-1.5 top-1.5 rounded bg-black/70 px-1.5 text-[10px] font-bold text-amber-300">★ {m.vote_average?.toFixed(1)}</span>
        {showCountdown && date && <span className="absolute inset-x-1.5 bottom-1.5 rounded bg-accent/90 px-1 text-center text-[10px] font-bold text-bg">{countdown(date)}</span>}
      </button>
      <button aria-label={inList ? `Remove ${title} from watchlist` : `Add ${title} to watchlist`} onClick={() => (inList ? remove('watchlist', m.id) : add('watchlist', { id: m.id, type, title, poster: m.poster_path, date, watched: false }))}
        className="absolute right-1.5 top-1.5 grid h-6 w-6 place-items-center rounded-full bg-black/70 text-white opacity-0 transition hover:text-accent group-hover:opacity-100 focus:opacity-100">{inList ? <Check size={13} /> : <Plus size={13} />}</button>
      <div className="p-2"><p className="truncate text-xs font-semibold">{title}</p><p className="text-[10px] text-muted">{date ? fmtDate(date, { day: 'numeric', month: 'short', year: 'numeric' }) : 'TBA'}</p></div>
    </div>
  )
}
export const PosterRow = ({ items, type, countdown }: { items: Media[]; type?: 'movie' | 'tv'; countdown?: boolean }) =>
  items.length ? <div className="flex gap-3 overflow-x-auto pb-2 scroll-thin">{items.map((m) => <Poster key={m.id} m={m} type={type ?? (m.media_type === 'tv' ? 'tv' : 'movie')} showCountdown={countdown} />)}</div> : <p className="py-6 text-center text-sm text-muted">Nothing here with these filters.</p>
