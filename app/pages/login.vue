<script setup lang="ts">
definePageMeta({ layout: 'auth' })
useHead({ title: 'Sign in – MINEX' })

const store = useMiningStore()
const route = useRoute()
const { startSession } = useCurrentUser()
const { notify } = useDialog()
const { $api } = useNuxtApp()

// mock mode: show the sample accounts so the demo is quick to try
const useMock = !!useRuntimeConfig().public.useMock
const demoAccounts = ref<{ role: string; email: string }[]>([])
const demoPassword = ref('')
if (useMock) {
  import('~/mock/server').then((m) => { demoAccounts.value = m.demoAccounts(); demoPassword.value = m.DEMO_PASSWORD })
}
function fillDemo(address: string) {
  email.value = address
  password.value = demoPassword.value
  typedEmail(); typedPassword()
  focus('f-password')
}
async function resetSample() {
  const m = await import('~/mock/server')
  m.resetMock()
  notify('Sample data reset to the starting data')
}

const email = ref('')
const password = ref('')
const showPassword = ref(false)
const busy = ref(false)
const formError = ref('')
const errors = reactive<{ email?: string; password?: string }>({})

// clear the errors as soon as the person types
const typedEmail = () => { errors.email = undefined; formError.value = '' }
const typedPassword = () => { errors.password = undefined; formError.value = '' }

// go back to the page they wanted (only pages inside this app)
const target = computed(() => {
  const r = route.query.redirect
  return typeof r === 'string' && r.startsWith('/') && !r.startsWith('//') && !r.startsWith('/login') ? r : '/'
})

const focus = (id: string) => nextTick(() => document.getElementById(id)?.focus())

async function submit() {
  const em = email.value.trim()
  errors.email = !em ? 'Enter your email address.'
    : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em) ? 'Enter a valid email address, like name@example.com.' : undefined
  errors.password = !password.value ? 'Enter your password.' : undefined
  if (errors.email) return focus('f-email')
  if (errors.password) return focus('f-password')

  busy.value = true
  formError.value = ''
  try {
    const res = await $api('/auth/login', { method: 'POST', body: { email: em, password: password.value } })
    const me = startSession(res)
    await store.loadAll()
    notify(`Welcome back, ${me.full_name.split(' ')[0] || 'there'}`)
    await navigateTo(target.value)
  } catch (e: any) {
    formError.value = e?.data?.message || 'Could not sign in. Check your connection and try again.'
    password.value = ''
    busy.value = false
    focus('f-password')
  }
}

</script>

<template>
  <div class="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
    <section class="flex flex-col justify-between gap-10 bg-brand p-8 text-cream [--focus:var(--color-cream)] lg:p-14" aria-label="About MINEX">
      <img src="/logo-light.png" alt="MINEX" width="600" height="406" class="h-20 w-auto self-start">
      <div>
        <p class="text-4xl font-bold italic leading-tight md:text-5xl">Know the state of every machine.</p>
        <p class="mt-4 max-w-md text-lg text-cream/85">One place to see what is available, in use, under maintenance, or out of service across your mining sites.</p>
      </div>
    </section>

    <section class="flex flex-col items-center justify-center gap-6 p-6 lg:p-14">
      <form class="card w-full max-w-md" novalidate aria-labelledby="signin-title" @submit.prevent="submit">
        <h1 id="signin-title">Sign in</h1>
        <p class="mb-5 mt-1 text-muted">Use your MINEX account to continue.</p>

        <p v-if="formError" role="alert" class="bad mb-4 rounded-2xl px-4 py-3 font-medium">{{ formError }}</p>

        <UiField v-slot="a" name="email" label="Email" required :error="errors.email">
          <input v-bind="a" v-model="email" type="email" maxlength="150" autocomplete="username" placeholder="name@example.com" @input="typedEmail">
        </UiField>

        <UiField v-slot="a" name="password" label="Password" required :error="errors.password">
          <div class="relative">
            <input v-bind="a" v-model="password" :type="showPassword ? 'text' : 'password'" maxlength="250" autocomplete="current-password" class="pr-14" @input="typedPassword">
            <button
              type="button" :aria-label="showPassword ? 'Hide password' : 'Show password'" :aria-pressed="showPassword"
              class="absolute right-1 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-full hover:bg-sand" @click="showPassword = !showPassword"
            ><UiAppIcon :name="showPassword ? 'hide' : 'view'" /></button>
          </div>
        </UiField>

        <button type="submit" class="btn btn-solid mt-2 w-full" :disabled="busy">{{ busy ? 'Signing in…' : 'Sign in' }}</button>
        <p class="mt-4 text-center text-muted">Forgot your password? Contact your Admin.</p>
      </form>

      <aside v-if="useMock" class="w-full max-w-md rounded-3xl bg-paper/70 p-5 text-muted" aria-label="Demo accounts">
        <p class="font-semibold text-ink">Demo mode (mock backend)</p>
        <div class="my-3 flex flex-wrap gap-2">
          <button v-for="a in demoAccounts" :key="a.role" type="button" class="btn" @click="fillDemo(a.email)">{{ a.role }}</button>
        </div>
        <p>Fills in a sample account. Password for all demo accounts: <b class="text-ink">{{ demoPassword }}</b>.</p>
        <p class="mt-2">Changes are saved in this browser only.
          <button type="button" class="underline hover:text-ink" @click="resetSample">Reset sample data</button>
        </p>
      </aside>
    </section>
  </div>
</template>
