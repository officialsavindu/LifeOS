import { addDays } from './utils'
import type { Media, Game, NewsItem, Deal } from './api'
const ph = (seed: string | number, w = 300, h = 450) => `https://picsum.photos/seed/lifeos${seed}/${w}/${h}`
const m = (id: number, title: string, d: number, g: number[], tv = false): Media => ({ id, [tv ? 'name' : 'title']: title, poster_path: null, backdrop_path: null, [tv ? 'first_air_date' : 'release_date']: addDays(d), vote_average: 6.5 + (id % 30) / 10, genre_ids: g, original_language: 'en', media_type: tv ? 'tv' : 'movie', overview: 'Mock data — add TMDB_API_KEY to load real titles.' } as Media)
export const movies = () => ({ results: [m(1, 'Nebula Drift', -20, [878]), m(2, 'Iron Vanguard', -8, [28, 878]), m(3, 'The Hollow Crown', -40, [14]), m(4, 'Night Signal', -3, [27]), m(5, 'Pixel Rebels', -60, [16]), m(6, 'Orbit 9', -12, [878]), m(7, 'Shadow Protocol', -2, [28]), m(8, 'Dragonfall', -30, [14])] })
export const upcomingMovies = () => ({ results: [m(11, 'Starbreaker', 4, [878]), m(12, 'Crimson Knight', 9, [28]), m(13, 'The Last Rune', 18, [14]), m(14, 'Static', 26, [27]), m(15, 'Mecha Dawn', 40, [16, 878]), m(16, 'Quantum Heist', 55, [878])] })
export const series = () => ({ results: [m(21, 'Void Station S2', 2, [10765], true), m(22, 'The Guild of Ash', 7, [10765], true), m(23, 'Neon District', 14, [80], true), m(24, 'Hollowmere', 21, [9648], true)] })
export const providers = () => ({ results: [[8, 'Netflix'], [119, 'Amazon Prime Video'], [337, 'Disney Plus'], [350, 'Apple TV Plus'], [1899, 'Max']].map(([id, n], i) => ({ provider_id: id as number, provider_name: n as string, logo_path: '', display_priority: i })) })
const G = (id: number, name: string, d: number, p: string[]): Game => ({ id, name, slug: name.toLowerCase().replace(/\W+/g, '-'), released: addDays(d), background_image: ph('g' + id, 600, 340), platforms: p.map((n) => ({ platform: { name: n } })) })
export const games = () => ({ results: [G(1, 'Chrono Vanguard', 3, ['PC', 'PlayStation 5']), G(2, 'Hollow Signal', 10, ['PC', 'Xbox Series S/X']), G(3, 'Neon Requiem', 16, ['PC', 'PlayStation 5', 'Xbox Series S/X']), G(4, 'Tiny Lantern', 22, ['Nintendo Switch', 'PC']), G(5, 'Iron Tide', 35, ['PlayStation 5']), G(6, 'Starforge Tactics', 50, ['PC'])] })
const T = ['Mock: Huge open-world RPG gets surprise release date', 'Mock: PC port runs at 120fps on mid-range GPUs', 'Mock: Xbox showcase recap — every announcement', 'Mock: Indie roguelike tops Steam charts', 'Mock: PS5 system update adds new features', 'Mock: Switch successor rumours heat up']
export const news = (feeds: string): { items: NewsItem[] } => ({ items: T.map((t, i) => ({ title: t, link: '#', source: feeds.split(',')[i % feeds.split(',').length], date: new Date(Date.now() - i * 3.7e6).toISOString(), thumb: ph('n' + i + feeds, 320, 180), categories: [] })) })
export const deals = (): Deal[] => [
  { id: 'e1', title: 'Mock Free Game', image: ph('e1', 460, 215), url: 'https://store.epicgames.com/free-games', source: 'Epic', price: 0, ends: addDays(5) },
  { id: 'gp1', title: 'Mock Giveaway (Steam Key)', image: ph('gp1', 460, 215), url: 'https://www.gamerpower.com', source: 'GamerPower', price: 0, normal: 19.99 },
  { id: 's1', title: 'Mock Steam Deal', image: ph('s1', 460, 215), url: 'https://store.steampowered.com', source: 'Steam', price: 4.99, normal: 19.99, savings: 75 },
  { id: 's2', title: 'Another Steam Deal', image: ph('s2', 460, 215), url: 'https://store.steampowered.com', source: 'Steam', price: 9.99, normal: 39.99, savings: 75 },
]
export const steamTop = () => ['Counter-Strike 2', 'Steam Deck', 'Mock Shooter', 'Mock RPG', 'Mock Survival'].map((n, i) => ({ id: i, name: n, image: ph('st' + i, 231, 87), price: i * 10, discount: i % 2 ? 20 : 0 }))
export const steamPlayed = () => [730, 570, 578080, 1172470, 252490].map((id, i) => ({ id, rank: i + 1, peak: 1_200_000 / (i + 1), image: `https://cdn.cloudflare.steamstatic.com/steam/apps/${id}/capsule_231x87.jpg` }))
export const status = () => ({ services: ['Steam', 'Epic', 'PSN', 'Xbox Live', 'Discord'].map((n) => ({ id: n.toLowerCase(), name: n, status: 'unknown' as const, detail: 'Mock — run with `vercel dev`', url: '' })) })
export const rates = () => ({ rates: { USD: 1, LKR: 300, EUR: 0.92, GBP: 0.79, INR: 84, AUD: 1.5, JPY: 150, SGD: 1.34, AED: 3.67 }, time_last_update_utc: 'mock' })
