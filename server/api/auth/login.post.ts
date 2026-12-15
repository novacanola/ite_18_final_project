// POST /api/auth/login  { email, password }
// SAMPLE ONLY: checks the shared demo password and remembers the user in a cookie.
// A real backend checks the password hash and hands back a signed token or session instead.
import { DEMO_PASSWORD } from '../../../shared/constants'

export default defineEventHandler(async (event) => {
  const body = (await readBody(event)) ?? {}
  const email = String(body.email ?? '').trim().toLowerCase()
  const password = String(body.password ?? '')
  if (!email || !password) throw createError({ statusCode: 422, message: 'Enter your email and password.' })

  const users = await readTable('users')
  const user = users.find(u => u.email.toLowerCase() === email)
  if (!user || password !== DEMO_PASSWORD) {
    throw createError({ statusCode: 401, message: 'Incorrect email or password. Check them and try again.' })
  }
  if (!user.is_active) {
    throw createError({ statusCode: 403, message: 'This account is inactive. Ask an Admin to reactivate it.' })
  }

  setCookie(event, 'minex_user', String(user.user_id), { path: '/', sameSite: 'lax', maxAge: 60 * 60 * 8 })
  return { user_id: user.user_id, full_name: user.full_name }
})
