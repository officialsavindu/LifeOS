import { send, UA } from './_util.js'
type S = { id: string; name: string; status: 'up' | 'degraded' | 'down' | 'unknown'; detail: string; url: string }
async function statuspage(id: string, name: string, base: string): Promise<S> {
  const r = await fetch(`${base}/api/v2/status.json`); const j: any = await r.json()
  const ind = j.status?.indicator
  return { id, name, url: base, detail: j.status?.description ?? '', status: ind === 'none' ? 'up' : ind === 'minor' ? 'degraded' : ind ? 'down' : 'unknown' }
}
async function reach(id: string, name: string, probe: string, url: string): Promise<S> {
  const t = Date.now(); const r = await fetch(probe, { method: 'GET', headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(6000) })
  return { id, name, url, status: r.ok ? 'up' : 'degraded', detail: r.ok ? `Reachable (${Date.now() - t} ms)` : `HTTP ${r.status}` }
}
export default async function handler(_req: any, res: any) {
  const checks: [string, string, () => Promise<S>][] = [
    ['steam', 'Steam', () => reach('steam', 'Steam', 'https://api.steampowered.com/ISteamWebAPIUtil/GetServerInfo/v1/', 'https://steamstat.us')],
    ['epic', 'Epic', () => statuspage('epic', 'Epic', 'https://status.epicgames.com')],
    ['psn', 'PSN', () => reach('psn', 'PSN', 'https://status.playstation.com/', 'https://status.playstation.com')],
    ['xbox', 'Xbox Live', () => reach('xbox', 'Xbox Live', 'https://support.xbox.com/en-US/xbox-live-status', 'https://support.xbox.com/xbox-live-status')],
    ['discord', 'Discord', () => statuspage('discord', 'Discord', 'https://discordstatus.com')],
  ]
  const out = await Promise.all(checks.map(([id, name, fn]) => fn().catch((): S => ({ id, name, status: 'unknown', detail: 'Check failed', url: '' }))))
  send(res, 200, { services: out, checkedAt: new Date().toISOString() }, 120)
}
