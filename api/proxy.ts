import { send, UA } from './_util.js'
// Keyless CORS proxy for an allowlist of public JSON APIs. GET /api/proxy?url=...
const HOSTS = ['www.gamerpower.com', 'www.cheapshark.com', 'store-site-backend-static.ak.epicgames.com', 'store.steampowered.com', 'api.steampowered.com']
export default async function handler(req: any, res: any) {
  let u: URL
  try { u = new URL(String(req.query.url)) } catch { return send(res, 400, { error: 'Bad url' }) }
  if (u.protocol !== 'https:' || !HOSTS.includes(u.hostname)) return send(res, 403, { error: 'Host not allowed' })
  const r = await fetch(u, { headers: { 'User-Agent': UA, Accept: 'application/json' } })
  const text = await r.text()
  res.setHeader('Content-Type', 'application/json')
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Cache-Control', 's-maxage=1800, stale-while-revalidate=7200')
  res.status(r.status).send(text)
}
