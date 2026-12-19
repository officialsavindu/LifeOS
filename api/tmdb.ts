import { send, noKey } from './_util.js'
// GET /api/tmdb?path=/movie/popular&page=1&region=LK
const ALLOWED = /^\/(movie|tv|trending|discover|search|watch|genre)\b[\w/\-]*$/
export default async function handler(req: any, res: any) {
  const key = process.env.TMDB_API_KEY
  if (!key) return noKey(res, 'TMDB_API_KEY')
  const { path = '', ...rest } = req.query as Record<string, string>
  if (!ALLOWED.test(path)) return send(res, 400, { error: 'Bad path' })
  const qs = new URLSearchParams(rest)
  // v4 read tokens are long JWTs; v3 keys are 32 chars
  const bearer = key.length > 40
  if (!bearer) qs.set('api_key', key)
  const r = await fetch(`https://api.themoviedb.org/3${path}?${qs}`, { headers: bearer ? { Authorization: `Bearer ${key}` } : {} })
  send(res, r.status, await r.json(), 1800)
}
