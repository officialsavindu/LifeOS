import { send, noKey } from './_util.js'
// Optional NewsData.io tech news. Client falls back to RSS when NO_KEY.
export default async function handler(_req: any, res: any) {
  const key = process.env.NEWSDATA_API_KEY
  if (!key) return noKey(res, 'NEWSDATA_API_KEY')
  const r = await fetch(`https://newsdata.io/api/1/latest?apikey=${key}&category=technology&language=en`)
  const j: any = await r.json()
  const items = (j.results ?? []).map((a: any) => ({ title: a.title, link: a.link, source: a.source_name || a.source_id, date: a.pubDate, thumb: a.image_url, categories: a.category ?? [] }))
  send(res, r.status, { items }, 900)
}
