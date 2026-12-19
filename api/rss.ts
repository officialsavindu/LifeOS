import { send, UA } from './_util.js'
// GET /api/rss?feeds=ign,pcgamer  → merged JSON items
const FEEDS: Record<string, { name: string; url: string }> = {
  ign: { name: 'IGN', url: 'https://feeds.feedburner.com/ign/games-all' },
  pcgamer: { name: 'PC Gamer', url: 'https://www.pcgamer.com/rss/' },
  eurogamer: { name: 'Eurogamer', url: 'https://www.eurogamer.net/feed' },
  rps: { name: 'Rock Paper Shotgun', url: 'https://www.rockpapershotgun.com/feed' },
  gamespot: { name: 'GameSpot', url: 'https://www.gamespot.com/feeds/news/' },
  verge: { name: 'The Verge', url: 'https://www.theverge.com/rss/index.xml' },
  ars: { name: 'Ars Technica', url: 'https://feeds.arstechnica.com/arstechnica/index' },
  wired: { name: 'Wired', url: 'https://www.wired.com/feed/rss' },
}
const decode = (s = '') => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&#8217;/g, '’').replace(/&#8216;/g, '‘').replace(/&#8220;|&#8221;/g, '"').trim()
const tag = (xml: string, t: string) => decode(xml.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`, 'i'))?.[1])
function parse(xml: string, source: string, id: string) {
  const blocks = xml.match(/<(item|entry)[\s>][\s\S]*?<\/(item|entry)>/gi) ?? []
  return blocks.slice(0, 25).map((b) => {
    const link = tag(b, 'link') || b.match(/<link[^>]*href="([^"]+)"/i)?.[1] || ''
    const thumb = b.match(/<media:(?:content|thumbnail)[^>]*url="([^"]+)"/i)?.[1] || b.match(/<enclosure[^>]*url="([^"]+)"/i)?.[1] || decode(b).match(/<img[^>]*src="([^"]+)"/i)?.[1] || null
    const cats = [...b.matchAll(/<category[^>]*>([\s\S]*?)<\/category>/gi)].map((m) => decode(m[1]))
    return { title: tag(b, 'title').replace(/<[^>]+>/g, ''), link, source, sourceId: id, date: tag(b, 'pubDate') || tag(b, 'published') || tag(b, 'updated') || tag(b, 'dc:date'), thumb, categories: cats }
  })
}
export default async function handler(req: any, res: any) {
  const ids = String(req.query.feeds || 'ign,pcgamer,eurogamer,rps,gamespot').split(',').filter((f) => FEEDS[f])
  const results = await Promise.allSettled(ids.map(async (id) => {
    const r = await fetch(FEEDS[id].url, { headers: { 'User-Agent': UA } })
    if (!r.ok) throw new Error(`${id} ${r.status}`)
    return parse(await r.text(), FEEDS[id].name, id)
  }))
  const items = results.flatMap((r) => (r.status === 'fulfilled' ? r.value : []))
  items.sort((a, b) => +new Date(b.date) - +new Date(a.date))
  send(res, 200, { items, failed: ids.filter((_, i) => results[i].status === 'rejected') }, 900)
}
