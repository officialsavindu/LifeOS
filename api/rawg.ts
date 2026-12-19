import { send, noKey } from './_util.js'
// GET /api/rawg?path=/games&dates=...&ordering=released
export default async function handler(req: any, res: any) {
  const key = process.env.RAWG_API_KEY
  if (!key) return noKey(res, 'RAWG_API_KEY')
  const { path = '/games', ...rest } = req.query as Record<string, string>
  if (!/^\/games[\w/\-]*$/.test(path)) return send(res, 400, { error: 'Bad path' })
  const qs = new URLSearchParams({ ...rest, key })
  const r = await fetch(`https://api.rawg.io/api${path}?${qs}`)
  send(res, r.status, await r.json(), 21600)
}
