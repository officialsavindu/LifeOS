// Shared helpers for Vercel functions (files starting with _ are not routed).
export function send(res: any, status: number, body: unknown, maxAge = 600) {
  res.setHeader('Content-Type', 'application/json')
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Cache-Control', `s-maxage=${maxAge}, stale-while-revalidate=${maxAge * 6}`)
  res.status(status).send(JSON.stringify(body))
}
export const noKey = (res: any, name: string) => send(res, 503, { error: 'NO_KEY', key: name }, 0)
export const UA = 'Mozilla/5.0 (LifeOS dashboard; +https://vercel.app)'
