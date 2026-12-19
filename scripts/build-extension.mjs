// Turns dist-extension/ into an unpacked Chrome/Edge extension that replaces the New Tab page.
import { writeFileSync, copyFileSync } from 'node:fs'
writeFileSync('dist-extension/manifest.json', JSON.stringify({
  manifest_version: 3, name: 'LifeOS New Tab', version: '1.0.0', description: 'LifeOS command center as your new tab',
  chrome_url_overrides: { newtab: 'index.html' }, icons: { 128: 'icon.svg' },
  host_permissions: ['https://*.vercel.app/*', 'https://api.open-meteo.com/*', 'https://geocoding-api.open-meteo.com/*', 'https://open.er-api.com/*'],
  content_security_policy: { extension_pages: "script-src 'self'; object-src 'self'" },
}, null, 2))
copyFileSync('public/icon.svg', 'dist-extension/icon.svg')
console.log('✔ Extension ready in dist-extension/ — load it via chrome://extensions → Load unpacked')
