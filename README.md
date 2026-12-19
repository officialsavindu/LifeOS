# ⚡ LifeOS — Command Center Start Page

A PC-first, gaming-launcher-style browser start page for geeks, PC/console gamers and Western movie & series fans in Sri Lanka 🇱🇰.

**Stack:** Vite · React 18 · TypeScript · Tailwind · TanStack Query · Zustand (localStorage) · react-grid-layout · Vercel serverless functions · PWA

---

## 🚀 Quick start

```bash
npm install
cp .env.example .env.local   # paste your keys (no quotes, no spaces)
npm run dev          # runs the UI AND the /api functions locally → http://localhost:5173
# (restart the dev server after editing .env.local; the terminal prints which keys loaded)
```

The app is built to run without keys. Any widget whose key is missing or whose `/api` isn't running shows a yellow **"Mock data"** badge instead of breaking.

## 🔑 Free API keys

| Key | Where | Notes |
|---|---|---|
| `TMDB_API_KEY` | themoviedb.org → Sign up → Settings → **API** → Request "Developer" key | Either the v3 *API Key* or the v4 *Read Access Token* works. |
| `RAWG_API_KEY` | rawg.io/apidocs → **Get API Key** | Free for non-commercial use; credit RAWG (already in the footer). |
| `NEWSDATA_API_KEY` *(optional)* | newsdata.io → Register → Dashboard | Without it, Tech News falls back to The Verge / Ars Technica / Wired RSS. |

**No key needed:** Open-Meteo (weather), open.er-api.com (rates), GamerPower, CheapShark, Epic free games, Steam store/charts, and the RSS feeds. The ones without CORS go through the `/api/proxy` allowlist.

Keys live **only** on the server (`/api/*`). Never prefix them with `VITE_`.

## ☁️ Deploy to Vercel

1. Push to GitHub, then go to **vercel.com → Add New → Project** and import the repo (framework: Vite is auto-detected).
2. **Settings → Environment Variables**: add `TMDB_API_KEY`, `RAWG_API_KEY`, `NEWSDATA_API_KEY` (Production + Preview).
3. Deploy. `vercel.json` already rewrites SPA routes and sets edge caching on `/api`.

CLI alternative: `vercel` → `vercel env add TMDB_API_KEY` → `vercel --prod`.

## 🏠 Use as your new-tab / start page

- **Simplest:** install the PWA (address-bar ⊕ icon) and set your browser's *home/startup page* to the deployed URL.
- **True new-tab override (Chrome/Edge):** `cp .env.extension.example .env.extension`, set `VITE_API_BASE` to your Vercel URL, run `npm run build:ext`, then **chrome://extensions → Developer mode → Load unpacked → `dist-extension/`**.

## ⌨️ Keyboard shortcuts (all rebindable in Settings → Keyboard)

| Keys | Action |
|---|---|
| `/` | Focus search · `Ctrl+K` command palette |
| `Alt+1…9` | Open pinned shortcut 1–9 (or give any shortcut a custom combo) |
| `G G` / `G M` / `G C` / `G U` / `G P` | Jump to Gaming / Movies / Calendar / Utilities / Productivity |
| `T` | Toggle theme · `F` Focus Mode · `E` edit layout · `L` lock layout |
| `N` / `Shift+N` | New note / new to-do · `Ctrl+Shift+N` quick capture* |
| `Ctrl+Shift+1–4` | Gaming / Movie Night / Work / Minimal presets |
| `P` | Start/pause timer · `S` add shortcut · `,` settings · `?` help · `Esc` close/exit |

\*Chrome and Edge reserve `Ctrl+Shift+N` for incognito on normal pages. It does work inside the extension/PWA window; otherwise use the floating **+** button or rebind it.

Single-key shortcuts are ignored while you type. The central registry is in `src/lib/hotkeys.ts`. Any widget can call `useHotAction({...})` to add its own shortcut, and it then shows up automatically in the help modal, the palette and Settings, with conflict detection.

## 🔎 Search prefixes
`g` Google · `yt` YouTube · `r` Reddit · `gh` GitHub · `steam` · `imdb` · `tmdb` (in-app results) · `wiki` · `hltb` · `amz`. A plain query first matches your shortcuts by name, then searches your default engine. Type `>` in an empty search bar to open command mode.

## 🗂 Project structure
```
api/                 Vercel functions: tmdb, rawg, rss, news, proxy (allowlist), status
src/lib/             api.ts (typed clients + mock fallback), mock.ts, hotkeys.ts, search.ts, ics.ts, open.ts
src/store/           Zustand + persist: settings, shortcuts, data, layout, keybindings, ui
src/components/      Grid, ShortcutsDock, SearchBar, CommandPalette, Settings, Help, QuickCapture, TrailerModal, ui
src/widgets/         registry.ts (+ presets) and code-split groups: Gaming / Movie / Calendar / Utility / Productivity
```
**Caching (staleTime):** news 15 min · rates 1 h · deals/Steam 1 h · releases & TMDB 6 h · status 2 min.
**Western filter:** TMDB discover calls use `with_original_language=en`. Every list is also filtered client-side to `en` and excludes `hi, ta, te, si, ml` (plus `kn, bn, mr, pa`).

## 📜 Attribution
This product uses the TMDB API but is not endorsed or certified by TMDB. Streaming availability is provided by JustWatch. Game data comes from RAWG. Sri Lankan cinema sections are deep links only, because Scope, PVR and Savoy have no public API.

## 🧭 Nice-to-have next steps
- **Chrome/Edge Web Store build:** polish `scripts/build-extension.mjs` (PNG icons, `chrome.storage` sync).
- **Discord webhook alerts:** add a Vercel Cron (`vercel.json → crons`) that checks watchlist/backlog release dates daily and POSTs to a user-provided webhook URL.
- **Twitch "who's live":** Twitch Helix `/streams?user_login=` via a new `api/twitch.ts` (client-credentials token stored server-side).
- **Steam profile:** `ISteamUser/GetPlayerSummaries` + `IPlayerService/GetOwnedGames` via `api/steam.ts` (with a `STEAM_API_KEY`), to auto-fill the backlog with playtime.
- Cloud sync of the export JSON (GitHub Gist or Vercel KV) for multi-device use.
