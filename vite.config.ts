import { defineConfig, loadEnv, type Plugin, type ViteDevServer } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

/**
 * Runs the /api/*.ts Vercel functions inside `npm run dev`, so you don't need `vercel dev` locally.
 * Keys come from .env.local (or .env) and stay server-side — they are never sent to the browser.
 */
function localApi(): Plugin {
  return {
    name: 'lifeos-local-api',
    apply: 'serve',
    configureServer(server: ViteDevServer) {
      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url ?? '/', 'http://localhost')
        const m = url.pathname.match(/^\/api\/([a-z0-9-]+)\/?$/i)
        if (!m || m[1].startsWith('_')) return next()
        try {
          const mod = await server.ssrLoadModule(`/api/${m[1]}.ts`)
          const vreq = Object.assign(req, { query: Object.fromEntries(url.searchParams) })
          const vres = Object.assign(res, {
            status(code: number) { res.statusCode = code; return vres },
            send(body: unknown) { res.end(typeof body === 'string' || body instanceof Buffer ? body : JSON.stringify(body)); return vres },
            json(body: unknown) { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(body)); return vres },
          })
          await mod.default(vreq, vres)
        } catch (e: any) {
          if (e?.code === 'ERR_LOAD_URL' || /Failed to load url/.test(String(e?.message))) return next()
          console.error(`[api/${m[1]}]`, e)
          res.statusCode = 500
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ error: String(e?.message ?? e) }))
        }
      })
    },
  }
}

export default defineConfig(({ mode }) => {
  // Load ALL vars (no VITE_ prefix filter) into process.env for the local API functions only.
  const env = loadEnv(mode, process.cwd(), '')
  for (const k of ['TMDB_API_KEY', 'RAWG_API_KEY', 'NEWSDATA_API_KEY']) if (env[k]) process.env[k] = env[k].trim()
  if (mode === 'development') {
    const status = (k: string) => `${k}: ${process.env[k] ? '✔ loaded' : '✘ missing (mock data)'}`
    console.log('\n  LifeOS API keys →', ['TMDB_API_KEY', 'RAWG_API_KEY', 'NEWSDATA_API_KEY'].map(status).join(' | '), '\n')
  }
  return {
    base: mode === 'extension' ? './' : '/',
    build: { outDir: mode === 'extension' ? 'dist-extension' : 'dist', rollupOptions: { output: { manualChunks: { grid: ['react-grid-layout'], query: ['@tanstack/react-query'] } } } },
    plugins: [
      react(),
      localApi(),
      mode !== 'extension' && VitePWA({
        registerType: 'autoUpdate',
        devOptions: { enabled: false },
        includeAssets: ['icon.svg'],
        manifest: {
          name: 'LifeOS — Command Center',
          short_name: 'LifeOS',
          description: 'Gaming launcher-style start page for geeks in Sri Lanka',
          theme_color: '#05070d',
          background_color: '#05070d',
          display: 'standalone',
          start_url: '/',
          icons: [{ src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' }],
        },
        workbox: {
          navigateFallback: '/index.html',
          navigateFallbackDenylist: [/^\/api\//],
          runtimeCaching: [
            { urlPattern: /^https:\/\/image\.tmdb\.org\//, handler: 'CacheFirst', options: { cacheName: 'tmdb-img', expiration: { maxEntries: 400, maxAgeSeconds: 604800 } } },
            { urlPattern: /\/api\//, handler: 'NetworkFirst', options: { cacheName: 'api', networkTimeoutSeconds: 6 } },
          ],
        },
      }),
    ],
  }
})
