// Loads the data before any page opens – but only when someone is already signed in.
// (Right after a fresh login, the login page loads the data itself.)
export default defineNuxtPlugin({
  name: 'load-data',
  dependsOn: ['pinia', 'api'],
  async setup() {
    const token = useCookie<string | null>('minex_token')
    if (token.value) await callOnce('tables', () => useMiningStore().loadAll())
  }
})
