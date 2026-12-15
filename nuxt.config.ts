// https://nuxt.com/docs/api/configuration/nuxt-config
import tailwindcss from '@tailwindcss/vite'

// '/' while developing; on GitHub Pages the build sets NUXT_APP_BASE_URL=/ITE-18-FINAL-PROJECT/
const base = process.env.NUXT_APP_BASE_URL || '/'
// The mock backend is ON unless you set NUXT_PUBLIC_USE_MOCK=false (then the real API at NUXT_PUBLIC_API_BASE is used)
const useMock = process.env.NUXT_PUBLIC_USE_MOCK !== 'false'

export default defineNuxtConfig({
  ssr: false, // static single-page app, so it can be hosted on GitHub Pages
  compatibilityDate: '2026-10-01',
  modules: ['@pinia/nuxt'],
  css: ['@/assets/css/main.css'],
  vite: { plugins: [tailwindcss()] },
  runtimeConfig: {
    public: {
      useMock,
      // the sample data is dated around this day; with the real backend, today's real date is used
      demoDate: useMock ? '2026-10-20' : '',
      apiBase: 'http://localhost:3000/api' // override with NUXT_PUBLIC_API_BASE
    }
  },
  nitro: {
    storage: { db: { driver: 'fs', base: './.data/db' } },
    devStorage: { db: { driver: 'fs', base: './.data/db' } }
  },
  app: {
    baseURL: base,
    pageTransition: { name: 'page', mode: 'out-in', duration: { enter: 650, leave: 180 } },
    head: {
      htmlAttrs: { lang: 'en' },
      title: 'MINEX – Mining Equipment Monitoring',
      link: [
        { rel: 'icon', type: 'image/png', href: `${base}favicon.png` },
        { rel: 'preload', as: 'font', type: 'font/woff2', href: `${base}fonts/Involve-VF.woff2`, crossorigin: 'anonymous' }
      ]
    }
  }
})