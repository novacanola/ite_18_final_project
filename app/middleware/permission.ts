import type { Permission } from '~/composables/useCurrentUser'

// lets a page say which permission it needs, e.g. definePageMeta({ permission: 'manageUsers' })
declare module '#app' {
  interface PageMeta { permission?: Permission }
}

export default defineNuxtRouteMiddleware((to) => {
  const needed = to.meta.permission
  if (!needed) return

  const { can } = useCurrentUser()
  if (!can(needed)) return navigateTo('/')
})