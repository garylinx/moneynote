import { displayFonts } from './scripts/display-fonts.js'
import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import { cloudflare } from '@cloudflare/vite-plugin'

export default defineConfig(({ mode, command }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const GOOGLE_CLIENT_ID = env.GOOGLE_CLIENT_ID?.trim() || ''
  if (command === 'build' && !GOOGLE_CLIENT_ID)
    throw Error('缺少 GOOGLE_CLIENT_ID')
  return {
    publicDir: 'static',
    build: {
      assetsInlineLimit: (file) =>
        file.endsWith('.woff2') ? false : undefined,
    },
    plugins: [
      displayFonts(),
      vue(),
      cloudflare({
        persistState: { path: '.wrangler/v2' },
        config: {
          vars: { GOOGLE_CLIENT_ID, ALLOWED_EMAILS: env.ALLOWED_EMAILS || '' },
        },
      }),
    ],
    define: { __GOOGLE_CLIENT_ID__: JSON.stringify(GOOGLE_CLIENT_ID) },
    server: {
      host: 'localhost',
      port: 5173,
      strictPort: true,
      headers: { 'Referrer-Policy': 'no-referrer-when-downgrade' },
      fs: {
        deny: [
          '**/.dev.vars*',
          '.env',
          '.env.*',
          '**/.git/**',
          '**/private/**',
          '**/.wrangler/**',
          '**/dist/moneynote/**',
          '*.{crt,pem}',
        ],
      },
    },
  }
})
