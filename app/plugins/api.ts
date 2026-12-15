// One shared fetch helper. Use it as:  const { $api } = useNuxtApp();  await $api('/equipment')
//  - mock mode (default):   answers come from app/mock/server.ts, running in the browser
//  - real mode:             NUXT_PUBLIC_USE_MOCK=false sends the requests to the backend at NUXT_PUBLIC_API_BASE
export default defineNuxtPlugin({
  name: 'api',
  setup() {
    const config = useRuntimeConfig()
    const today = useToday()
    const token = useCookie<string | null>('minex_token', { maxAge: 60 * 60 * 8, sameSite: 'lax' })

    async function expired() {
      if (!token.value) return
      token.value = null
      useCookie('minex_me').value = null
      await navigateTo('/login')
    }

    if (config.public.useMock) {
      const mock = async (path: string, options: any = {}) => {
        try {
          const { mockFetch } = await import('~/mock/server')
          return await mockFetch(path, { method: options.method, body: options.body, token: token.value }, { today })
        } catch (e: any) {
          if (e?.statusCode === 401) await expired()
          throw e
        }
      }
      return { provide: { api: mock as unknown as typeof $fetch } }
    }

    const api = $fetch.create({
      baseURL: config.public.apiBase,
      onRequest({ options }) {
        if (token.value) options.headers.set('Authorization', `Bearer ${token.value}`)
      },
      async onResponseError({ response }) {
        // NestJS sends validation errors as a list; the forms expect one text
        const m = response._data?.message
        if (Array.isArray(m)) response._data.message = m.join(' ')
        if (response.status === 401) await expired()
      }
    })
    return { provide: { api } }
  }
})
