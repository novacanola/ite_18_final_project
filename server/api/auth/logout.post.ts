// POST /api/auth/logout
export default defineEventHandler((event) => {
  deleteCookie(event, 'minex_user', { path: '/' })
  return { ok: true }
})
