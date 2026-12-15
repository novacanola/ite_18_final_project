// Every page needs a signed-in user, except the login page. Signed-in users skip the login page.
export default defineNuxtRouteMiddleware((to) => {
  const { isSignedIn } = useCurrentUser()

  if (to.path === '/login') return isSignedIn.value ? navigateTo('/') : undefined
  if (!isSignedIn.value) {
    return navigateTo({ path: '/login', query: to.fullPath === '/' ? {} : { redirect: to.fullPath } })
  }
})
