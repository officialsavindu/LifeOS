import * as mock from './mock'
import { addDays, today } from './utils'

/** Empty for the web app; set VITE_API_BASE=https://your-app.vercel.app when building the new-tab extension. */
const API = (import.meta.env.VITE_API_BASE as string | undefined) ?? ''
export class ApiError extends Error {}
/** Fetch a JSON endpoint. Falls back to mock data when the key is missing (503 NO_KEY) or /api isn't running (plain `vite` dev). */
async function getJSON<T>(url: string, fallback?: () => T): Promise<T & { __mock?: boolean }> {
  let r: Response
  try { r = await fetch(url) } catch (e) { if (fallback) return { ...(fallback() as any), __mock: true }; throw e }
  const ct = r.headers.get('content-type') ?? ''
  if (fallback && (r.status === 503 || r.status === 404 || (url.includes('/api/') && !ct.includes('json')))) {
    if (import.meta.env.DEV) console.warn(`[LifeOS] mock data for ${url.split('?')[0]} — ${r.status === 503 ? 'API key missing on server' : '/api not running'}`)
    return { ...(fallback() as any), __mock: true }
  }
  if (!r.ok) throw new ApiError(`${r.status} ${r.statusText}`)
  return r.json()
}
const proxy = (u: string) => `${API}/api/proxy?url=${encodeURIComponent(u)}`

/* ---------- TMDB ---------- */
export const IMG = (p: string | null | undefined, size: 'w92' | 'w185' | 'w342' | 'w500' | 'w780' | 'original' = 'w185') => (p ? `https://image.tmdb.org/t/p/${size}${p}` : '')
export type Media = { id: number; title?: string; name?: string; poster_path: string | null; backdrop_path?: string | null; release_date?: string; first_air_date?: string; vote_average: number; genre_ids: number[]; original_language: string; media_type?: 'movie' | 'tv'; overview?: string }
export const titleOf = (m: Media) => m.title ?? m.name ?? 'Untitled'
export const dateOf = (m: Media) => m.release_date ?? m.first_air_date ?? ''
const BLOCK = ['hi', 'ta', 'te', 'si', 'ml', 'kn', 'bn', 'mr', 'pa']
export const western = (list: Media[]) => list.filter((m) => m.original_language === 'en' && !BLOCK.includes(m.original_language))

type Page<T> = { results: T[] }
export function tmdb<T = Page<Media>>(path: string, params: Record<string, string | number> = {}, mockFn?: () => T) {
  const qs = new URLSearchParams({ path, language: 'en-US', ...Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v)])) })
  return getJSON<T>(`${API}/api/tmdb?${qs}`, mockFn)
}
const EN = { with_original_language: 'en' }
export const tmdbApi = {
  popular: () => tmdb('/movie/popular', { region: 'LK' }, mock.movies),
  trending: () => tmdb('/trending/all/week', {}, mock.movies),
  nowPlaying: () => tmdb('/movie/now_playing', { region: 'LK' }, mock.movies),
  upcoming: () => tmdb('/discover/movie', { ...EN, 'primary_release_date.gte': today(), 'primary_release_date.lte': addDays(180), sort_by: 'popularity.desc', region: 'US' }, mock.upcomingMovies),
  discover: (type: 'movie' | 'tv', p: Record<string, string | number>) => tmdb(`/discover/${type}`, { ...EN, sort_by: 'popularity.desc', ...p }, mock.movies),
  onTheAir: () => tmdb('/tv/on_the_air', {}, mock.series),
  upcomingSeries: () => tmdb('/discover/tv', { ...EN, 'first_air_date.gte': today(), 'first_air_date.lte': addDays(120), sort_by: 'popularity.desc' }, mock.series),
  lkStreaming: (providers: string, sort = 'primary_release_date.desc') => tmdb('/discover/movie', { ...EN, watch_region: 'LK', with_watch_providers: providers, with_watch_monetization_types: 'flatrate', sort_by: sort, 'primary_release_date.lte': today(), 'vote_count.gte': 20 }, mock.movies),
  providers: () => tmdb<{ results: { provider_id: number; provider_name: string; logo_path: string; display_priority: number }[] }>('/watch/providers/movie', { watch_region: 'LK' }, mock.providers),
  itemProviders: (type: 'movie' | 'tv', id: number) => tmdb<{ results: Record<string, { link: string; flatrate?: any[]; rent?: any[]; buy?: any[] }> }>(`/${type}/${id}/watch/providers`, {}, () => ({ results: {} })),
  videos: (type: 'movie' | 'tv', id: number) => tmdb<{ results: { key: string; site: string; type: string; official: boolean }[] }>(`/${type}/${id}/videos`, {}, () => ({ results: [{ key: 'dQw4w9WgXcQ', site: 'YouTube', type: 'Trailer', official: true }] })),
  search: (q: string) => tmdb('/search/multi', { query: q, include_adult: 'false' }, () => ({ results: mock.movies().results.filter((m) => titleOf(m).toLowerCase().includes(q.toLowerCase())) })),
}
export const GENRES = {
  'Sci-Fi': { movie: { with_genres: '878' }, tv: { with_genres: '10765' }, ids: [878, 10765] },
  Superhero: { movie: { with_keywords: '9715' }, tv: { with_keywords: '9715' }, ids: [] as number[] },
  Fantasy: { movie: { with_genres: '14' }, tv: { with_genres: '10765' }, ids: [14, 10765] },
  Horror: { movie: { with_genres: '27' }, tv: { with_genres: '9648' }, ids: [27] },
  'Anime-adjacent': { movie: { with_genres: '16', without_genres: '10751' }, tv: { with_genres: '16' }, ids: [16] },
} as const
export type GenreKey = keyof typeof GENRES

/* ---------- RAWG ---------- */
export type Game = { id: number; name: string; slug: string; released: string; background_image: string | null; platforms?: { platform: { name: string } }[]; genres?: { name: string }[] }
export const rawgApi = {
  upcoming: () => getJSON<{ results: Game[] }>(`${API}/api/rawg?${new URLSearchParams({ path: '/games', dates: `${today()},${addDays(183)}`, ordering: 'released', page_size: '30' })}`, mock.games),
  search: (q: string) => getJSON<{ results: Game[] }>(`${API}/api/rawg?${new URLSearchParams({ path: '/games', search: q, page_size: '5' })}`, () => ({ results: mock.games().results.filter((g) => g.name.toLowerCase().includes(q.toLowerCase())) })),
}
export const rawgImg = (u: string | null, w = 420) => (u ? u.replace('/media/', `/media/crop/600/400/`).replace('crop/600/400', w <= 420 ? 'crop/600/400' : 'resize/1280/-') : '')

/* ---------- RSS / news ---------- */
export type NewsItem = { title: string; link: string; source: string; sourceId?: string; date: string; thumb: string | null; categories: string[] }
export const newsApi = {
  rss: (feeds: string) => getJSON<{ items: NewsItem[] }>(`${API}/api/rss?feeds=${feeds}`, () => mock.news(feeds)),
  tech: async () => {
    const r = await getJSON<{ items: NewsItem[] }>(`${API}/api/news`, () => ({ items: [] }))
    return r.__mock || !r.items.length ? newsApi.rss('verge,ars,wired') : r
  },
}

/* ---------- Deals / free games / Steam ---------- */
export type Deal = { id: string; title: string; image: string; url: string; price?: number; normal?: number; savings?: number; source: string; ends?: string; platform?: string }
export const dealsApi = {
  epic: async (): Promise<Deal[]> => {
    const j: any = await getJSON(proxy('https://store-site-backend-static.ak.epicgames.com/freeGamesPromotions?locale=en-US&country=LK&allowCountries=LK'), () => ({ __m: 1 }))
    if (j.__mock) return mock.deals().filter((d) => d.source === 'Epic')
    return (j.data?.Catalog?.searchStore?.elements ?? [])
      .filter((e: any) => e.promotions?.promotionalOffers?.[0]?.promotionalOffers?.length && e.price?.totalPrice?.discountPrice === 0)
      .map((e: any): Deal => ({ id: e.id, title: e.title, source: 'Epic', price: 0, image: (e.keyImages.find((k: any) => k.type === 'OfferImageWide') ?? e.keyImages[0])?.url, url: `https://store.epicgames.com/p/${e.catalogNs?.mappings?.[0]?.pageSlug ?? e.productSlug ?? ''}`, ends: e.promotions.promotionalOffers[0].promotionalOffers[0].endDate }))
  },
  gamerpower: async (): Promise<Deal[]> => {
    const j: any = await getJSON(proxy('https://www.gamerpower.com/api/giveaways?type=game&sort-by=popularity'), () => ({ __m: 1 }))
    if (j.__mock) return mock.deals().filter((d) => d.source === 'GamerPower')
    return (Array.isArray(j) ? j : []).slice(0, 12).map((g: any): Deal => ({ id: String(g.id), title: g.title, image: g.thumbnail, url: g.open_giveaway_url, source: 'GamerPower', price: 0, normal: parseFloat(String(g.worth).replace('$', '')) || undefined, platform: g.platforms, ends: g.end_date !== 'N/A' ? g.end_date : undefined }))
  },
  cheapshark: async (): Promise<Deal[]> => {
    const j: any = await getJSON(proxy('https://www.cheapshark.com/api/1.0/deals?storeID=1&sortBy=Deal%20Rating&pageSize=15&onSale=1'), () => ({ __m: 1 }))
    if (j.__mock) return mock.deals().filter((d) => d.source === 'Steam')
    return (Array.isArray(j) ? j : []).map((d: any): Deal => ({ id: d.dealID, title: d.title, image: d.thumb, url: `https://store.steampowered.com/app/${d.steamAppID}`, source: 'Steam', price: +d.salePrice, normal: +d.normalPrice, savings: Math.round(+d.savings) }))
  },
}
export const steamApi = {
  topSellers: async () => {
    const j: any = await getJSON(proxy('https://store.steampowered.com/api/featuredcategories?cc=us&l=en'), () => ({ __m: 1 }))
    if (j.__mock) return mock.steamTop()
    return (j.top_sellers?.items ?? []).slice(0, 12).map((i: any) => ({ id: i.id, name: i.name, image: i.small_capsule_image ?? i.header_image, price: i.final_price / 100, discount: i.discount_percent }))
  },
  mostPlayed: async () => {
    const j: any = await getJSON(proxy('https://api.steampowered.com/ISteamChartsService/GetMostPlayedGames/v1/'), () => ({ __m: 1 }))
    if (j.__mock) return mock.steamPlayed()
    return (j.response?.ranks ?? []).slice(0, 12).map((r: any) => ({ id: r.appid, rank: r.rank, peak: r.peak_in_game, image: `https://cdn.cloudflare.steamstatic.com/steam/apps/${r.appid}/capsule_231x87.jpg` }))
  },
}
export const statusApi = () => getJSON<{ services: { id: string; name: string; status: 'up' | 'degraded' | 'down' | 'unknown'; detail: string; url: string }[] }>(`${API}/api/status`, mock.status)

/* ---------- Keyless public APIs (CORS-enabled) ---------- */
export const ratesApi = () => getJSON<{ rates: Record<string, number>; time_last_update_utc: string }>('https://open.er-api.com/v6/latest/USD', mock.rates)
export const weatherApi = {
  geocode: (q: string) => getJSON<{ results?: { name: string; country: string; latitude: number; longitude: number; admin1?: string }[] }>(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=5`),
  forecast: (lat: number, lon: number) => getJSON<any>(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m,relative_humidity_2m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=6`),
}
