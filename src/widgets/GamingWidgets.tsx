import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Trash2, CalendarPlus, Plus } from 'lucide-react'
import { newsApi, rawgApi, dealsApi, steamApi, statusApi, ratesApi, type NewsItem, type Deal } from '../lib/api'
import { useSettings } from '../store/settings'
import { useData, newId, type BacklogItem } from '../store/data'
import { Q, Chips, Tabs, SkeletonList } from '../components/ui'
import { cn, countdown, fmtDate, timeAgo } from '../lib/utils'
import { downloadIcs } from '../lib/ics'

const M15 = 15 * 6e4, H1 = 36e5, H6 = 6 * H1
const NEWS_TAGS = { PC: /\b(pc|steam|windows|nvidia|amd|gpu)\b/i, PlayStation: /\b(ps5|ps4|playstation|sony)\b/i, Xbox: /\b(xbox|game pass|microsoft)\b/i, Nintendo: /\b(nintendo|switch|mario|zelda|pok[eé]mon)\b/i, Indie: /\b(indie|itch|roguelike|kickstarter)\b/i }
type NewsTag = keyof typeof NEWS_TAGS

export function NewsList({ items, filter }: { items: NewsItem[]; filter?: RegExp }) {
  const list = items.filter((n) => !filter || filter.test(n.title + ' ' + n.categories.join(' ')))
  if (!list.length) return <p className="py-6 text-center text-sm text-muted">No stories match.</p>
  return (
    <ul className="space-y-2">{list.slice(0, 40).map((n, i) => (
      <li key={n.link + i}><a href={n.link} target="_blank" rel="noreferrer" className="flex gap-3 rounded-xl p-1.5 transition hover:bg-accent/10">
        {n.thumb ? <img src={n.thumb} alt="" loading="lazy" className="h-16 w-28 shrink-0 rounded-lg object-cover" onError={(e) => (e.currentTarget.style.visibility = 'hidden')} /> : <div className="h-16 w-28 shrink-0 rounded-lg bg-gradient-to-br from-accent/20 to-accent2/10" />}
        <div className="min-w-0"><p className="line-clamp-2 text-sm font-semibold leading-snug">{n.title}</p><p className="mt-1 text-[11px] text-muted"><span className="text-accent">{n.source}</span> · {timeAgo(n.date)}</p></div>
      </a></li>))}</ul>
  )
}

export function GamingNews() {
  const fav = useSettings((s) => s.platforms)
  const [tag, setTag] = useState<NewsTag | null>(fav.length === 1 ? ({ PC: 'PC', PS5: 'PlayStation', Xbox: 'Xbox', Switch: 'Nintendo' } as any)[fav[0]] : null)
  const q = useQuery({ queryKey: ['rss-gaming'], queryFn: () => newsApi.rss('ign,pcgamer,eurogamer,rps,gamespot'), staleTime: M15, refetchInterval: M15 })
  return (<><Chips label="Platform filter" options={Object.keys(NEWS_TAGS) as NewsTag[]} value={tag} onChange={setTag} /><Q q={q}>{(d) => <NewsList items={d.items} filter={tag ? NEWS_TAGS[tag] : undefined} />}</Q></>)
}

const PLAT_MATCH: Record<string, RegExp> = { PC: /pc/i, PS5: /playstation/i, Xbox: /xbox/i, Switch: /nintendo/i }
export function UpcomingGames() {
  const fav = useSettings((s) => s.platforms)
  const [plat, setPlat] = useState<string | null>(null)
  const q = useQuery({ queryKey: ['rawg-upcoming'], queryFn: rawgApi.upcoming, staleTime: H6 })
  return (
    <>
      <Chips label="Platform" options={['PC', 'PS5', 'Xbox', 'Switch'] as const} value={plat as any} onChange={setPlat} />
      <Q q={q}>{(d) => {
        const onFav = (g: any) => fav.some((p) => g.platforms?.some((x: any) => PLAT_MATCH[p]?.test(x.platform.name)))
        const list = d.results.filter((g) => !plat || g.platforms?.some((x) => PLAT_MATCH[plat].test(x.platform.name))).sort((a, b) => a.released.localeCompare(b.released) || +onFav(b) - +onFav(a))
        return (
          <ul className="grid gap-2">{list.map((g) => (
            <li key={g.id} className="group flex gap-3 rounded-xl p-1.5 hover:bg-fg/5">
              {g.background_image ? <img src={g.background_image.replace('/media/', '/media/crop/600/400/')} alt={`${g.name} cover`} loading="lazy" className="h-16 w-24 shrink-0 rounded-lg object-cover" /> : <div className="h-16 w-24 rounded-lg bg-fg/10" />}
              <div className="min-w-0 flex-1">
                <a href={`https://rawg.io/games/${g.slug}`} target="_blank" rel="noreferrer" className="block truncate text-sm font-semibold hover:text-accent">{g.name}</a>
                <p className="text-[11px] text-muted">{fmtDate(g.released, { day: 'numeric', month: 'short', year: 'numeric' })} · <b className="text-accent">{countdown(g.released)}</b></p>
                <div className="mt-1 flex flex-wrap gap-1">{g.platforms?.slice(0, 4).map((p) => <span key={p.platform.name} className={cn('rounded px-1.5 text-[10px]', onFav({ platforms: [p] }) ? 'bg-accent/20 text-accent' : 'bg-fg/10 text-muted')}>{p.platform.name.replace('PlayStation', 'PS').replace(' Series S/X', ' X|S')}</span>)}</div>
              </div>
              <button className="icon-btn opacity-0 group-hover:opacity-100 focus:opacity-100" aria-label={`Add ${g.name} to calendar`} onClick={() => downloadIcs([{ title: `${g.name} launches`, date: g.released, url: `https://rawg.io/games/${g.slug}` }], g.name)}><CalendarPlus size={14} /></button>
            </li>))}</ul>
        )
      }}</Q>
    </>
  )
}

export function useLkr() { const r = useQuery({ queryKey: ['rates'], queryFn: ratesApi, staleTime: H1 }); return r.data?.rates?.LKR ?? 300 }
const lkr = (usd: number, rate: number) => `≈ Rs ${Math.round(usd * rate).toLocaleString('en-LK')}`
function DealGrid({ deals }: { deals: Deal[] }) {
  const rate = useLkr()
  if (!deals.length) return <p className="py-6 text-center text-sm text-muted">Nothing right now.</p>
  return (
    <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">{deals.map((d) => (
      <li key={d.id}><a href={d.url} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-xl bg-fg/5 transition hover:-translate-y-0.5 hover:shadow-neon">
        <img src={d.image} alt="" loading="lazy" className="aspect-[460/215] w-full object-cover" />
        <div className="p-2.5">
          <p className="truncate text-sm font-semibold">{d.title}</p>
          <div className="mt-1 flex items-center gap-2 text-xs">
            {d.price === 0 ? <span className="rounded bg-emerald-400/20 px-1.5 font-bold text-emerald-300">FREE</span> : <span className="font-bold text-accent">${d.price?.toFixed(2)}</span>}
            {d.normal ? <span className="text-muted line-through">${d.normal.toFixed(2)}</span> : null}
            {d.savings ? <span className="rounded bg-rose-500/20 px-1 text-rose-300">-{d.savings}%</span> : null}
            <span className="ml-auto text-[10px] text-muted">{d.ends ? `ends ${countdown(d.ends)}` : d.platform ?? d.source}</span>
          </div>
          {d.price !== undefined && <p className="mt-0.5 text-[10px] text-muted">{d.price === 0 && d.normal ? `Worth ${lkr(d.normal, rate)}` : d.price ? lkr(d.price, rate) : ''}</p>}
        </div>
      </a></li>))}</ul>
  )
}
export function Deals() {
  const [tab, setTab] = useState<'Epic Free' | 'Giveaways' | 'Steam Deals'>('Epic Free')
  const q = useQuery({ queryKey: ['deals', tab], staleTime: H1, queryFn: tab === 'Epic Free' ? dealsApi.epic : tab === 'Giveaways' ? dealsApi.gamerpower : dealsApi.cheapshark })
  return <><Tabs tabs={['Epic Free', 'Giveaways', 'Steam Deals'] as const} value={tab} onChange={setTab} /><Q q={q}>{(d) => <DealGrid deals={d} />}</Q><p className="mt-2 text-[10px] text-muted">USD prices; LKR is approximate (open.er-api.com). Steam deals via CheapShark.</p></>
}

export function SteamTrending() {
  const [tab, setTab] = useState<'Top sellers' | 'Most played'>('Top sellers')
  const top = useQuery({ queryKey: ['steam-top'], queryFn: steamApi.topSellers, staleTime: H1, enabled: tab === 'Top sellers' })
  const played = useQuery({ queryKey: ['steam-played'], queryFn: steamApi.mostPlayed, staleTime: H1, enabled: tab === 'Most played' })
  return (
    <>
      <Tabs tabs={['Top sellers', 'Most played'] as const} value={tab} onChange={setTab} />
      {tab === 'Top sellers' ? <Q q={top}>{(d) => <ol className="space-y-1.5">{d.map((g: any, i: number) => <li key={g.id + '' + i}><a href={`https://store.steampowered.com/app/${g.id}`} target="_blank" rel="noreferrer" className="flex items-center gap-3 rounded-lg p-1 hover:bg-fg/5"><span className="w-5 text-right font-display text-xs text-muted">{i + 1}</span><img src={g.image} alt="" loading="lazy" className="h-9 w-24 rounded object-cover" /><span className="min-w-0 flex-1 truncate text-sm">{g.name}</span>{g.discount > 0 && <span className="rounded bg-rose-500/20 px-1 text-[10px] text-rose-300">-{g.discount}%</span>}</a></li>)}</ol>}</Q>
        : <Q q={played}>{(d) => <ol className="space-y-1.5">{d.map((g: any) => <li key={g.id}><a href={`https://store.steampowered.com/app/${g.id}`} target="_blank" rel="noreferrer" className="flex items-center gap-3 rounded-lg p-1 hover:bg-fg/5"><span className="w-5 text-right font-display text-xs text-muted">{g.rank}</span><img src={g.image} alt={`Steam app ${g.id}`} loading="lazy" className="h-9 w-24 rounded object-cover" /><span className="ml-auto text-xs text-accent">{Math.round(g.peak).toLocaleString()} peak</span></a></li>)}</ol>}</Q>}
    </>
  )
}

const STATUSES: BacklogItem['status'][] = ['Playing', 'Backlog', 'Finished', 'Dropped']
const SC: Record<string, string> = { Playing: 'text-emerald-300 bg-emerald-400/15', Backlog: 'text-sky-300 bg-sky-400/15', Finished: 'text-violet-300 bg-violet-400/15', Dropped: 'text-rose-300 bg-rose-400/15' }
export function Backlog() {
  const { backlog, add, upsert, remove } = useData()
  const [name, setName] = useState(''); const [view, setView] = useState<'Backlog' | 'Wishlist'>('Backlog'); const [st, setSt] = useState<string | null>(null)
  const list = backlog.filter((b) => (view === 'Wishlist' ? b.wishlist : !b.wishlist) && (!st || b.status === st))
  return (
    <>
      <Tabs tabs={['Backlog', 'Wishlist'] as const} value={view} onChange={setView} />
      <form className="mb-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (!name.trim()) return; add('backlog', { id: newId(), name: name.trim(), status: 'Backlog', notes: '', wishlist: view === 'Wishlist' }); setName('') }}>
        <input className="input" aria-label="Game name" placeholder={`Add to ${view.toLowerCase()}…`} value={name} onChange={(e) => setName(e.target.value)} /><button className="btn" aria-label="Add"><Plus size={14} /></button>
      </form>
      {view === 'Backlog' && <Chips label="Status" options={STATUSES} value={st as any} onChange={setSt} />}
      <ul className="space-y-2">{list.map((b) => (
        <li key={b.id} className="rounded-xl bg-fg/5 p-2">
          <div className="flex items-center gap-2">
            <span className="min-w-0 flex-1 truncate text-sm font-semibold">{b.name}</span>
            {!b.wishlist && <select aria-label="Status" value={b.status} onChange={(e) => upsert('backlog', b.id, { status: e.target.value as any })} className={cn('rounded-md border-0 px-1.5 py-0.5 text-[11px] font-semibold', SC[b.status])}>{STATUSES.map((s) => <option key={s} className="bg-card text-fg">{s}</option>)}</select>}
            {b.wishlist && <button className="chip" onClick={() => upsert('backlog', b.id, { wishlist: false, status: 'Backlog' })}>Got it</button>}
            <button className="icon-btn" aria-label={`Remove ${b.name}`} onClick={() => remove('backlog', b.id)}><Trash2 size={13} /></button>
          </div>
          {!b.wishlist && <div className="mt-1 flex gap-2"><input aria-label="Hours played" type="number" min={0} placeholder="hrs" className="input w-16 py-0.5 text-xs" value={b.hours ?? ''} onChange={(e) => upsert('backlog', b.id, { hours: e.target.value ? +e.target.value : undefined })} /><input aria-label="Notes" placeholder="Notes…" className="input py-0.5 text-xs" value={b.notes} onChange={(e) => upsert('backlog', b.id, { notes: e.target.value })} /></div>}
        </li>))}</ul>
      {!list.length && <p className="py-4 text-center text-sm text-muted">Empty — add something above.</p>}
    </>
  )
}

const DOT = { up: 'bg-emerald-400 shadow-[0_0_10px] shadow-emerald-400', degraded: 'bg-amber-400 shadow-[0_0_10px] shadow-amber-400', down: 'bg-rose-500 shadow-[0_0_10px] shadow-rose-500', unknown: 'bg-slate-500' }
export function ServiceStatus() {
  const q = useQuery({ queryKey: ['status'], queryFn: statusApi, staleTime: 2 * 6e4, refetchInterval: 5 * 6e4 })
  return <Q q={q} skeleton={<SkeletonList rows={2} thumb={false} />}>{(d) => (
    <ul className="flex flex-wrap gap-2">{d.services.map((s) => <li key={s.id}><a href={s.url || undefined} target="_blank" rel="noreferrer" title={s.detail} className="flex items-center gap-2 rounded-lg bg-fg/5 px-2.5 py-1.5 text-xs font-semibold hover:bg-fg/10"><span className={cn('h-2 w-2 rounded-full', DOT[s.status], s.status === 'up' && 'animate-glow')} aria-hidden />{s.name}<span className="sr-only">: {s.status}</span></a></li>)}</ul>
  )}</Q>
}
