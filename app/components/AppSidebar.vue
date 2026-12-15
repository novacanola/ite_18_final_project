<script setup lang="ts">
const store = useMiningStore()
const { user, roleName, can, signOut } = useCurrentUser()
const route = useRoute()

const links = computed(() => [
  { to: '/', label: 'Dashboard', icon: 'dashboard', show: true },
  { to: '/maintenance', label: 'Maintenance', icon: 'tool', show: true },
  { to: '/inspections', label: 'Inspections', icon: 'clip', show: true },
  { to: '/sites', label: 'Sites', icon: 'pin', show: true },
  { to: '/activity', label: 'Activity', icon: 'activity', show: can('viewActivity') },
  { to: '/users', label: 'Users', icon: 'users', show: can('manageUsers') }
].filter(link => link.show))

const isCurrent = (to: string) =>
  to === '/' ? route.path === '/' || route.path.startsWith('/equipment') : route.path.startsWith(to)
</script>

<template>
  <aside class="flex flex-col gap-3 bg-brand p-4 text-cream [--focus:var(--color-cream)] lg:sticky lg:top-0 lg:h-screen lg:w-64 lg:shrink-0">
    <NuxtLink to="/" aria-label="MINEX – go to the dashboard" class="block w-fit rounded-xl px-2 py-1">
      <img src="/logo-light.png" alt="MINEX" width="600" height="406" class="h-16 w-auto">
    </NuxtLink>
    <nav aria-label="Main" class="flex gap-1 overflow-x-auto lg:flex-col">
      <NuxtLink
        v-for="link in links" :key="link.to" :to="link.to"
        :aria-current="isCurrent(link.to) ? 'page' : undefined"
        class="flex min-h-11 shrink-0 items-center gap-3 rounded-full px-4 active:scale-[.97]"
        :class="isCurrent(link.to) ? 'bg-latte font-semibold text-ink' : 'hover:bg-white/10'"
      >
        <UiAppIcon :name="link.icon" />{{ link.label }}
      </NuxtLink>
    </nav>
    <div v-if="user" class="border-t border-white/20 px-2 pt-3 lg:mt-auto">
      <div class="flex items-center gap-3">
        <span class="grid size-10 shrink-0 place-items-center rounded-full bg-latte font-semibold text-ink" aria-hidden="true">{{ initials(user.full_name) }}</span>
        <div class="min-w-0">
          <p class="truncate font-semibold">{{ user.full_name }}</p>
          <p class="text-sm text-cream/80">{{ roleName }}</p>
        </div>
      </div>
      <button type="button" class="btn mt-3 w-full border-cream bg-transparent text-cream hover:bg-white/10" @click="signOut">Sign out</button>
    </div>
  </aside>
</template>