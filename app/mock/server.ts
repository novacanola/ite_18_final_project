// MOCK BACKEND. Answers the same routes as the real MEMS API (see the backend documentation), but runs inside the browser,
// so the app works on GitHub Pages without the NestJS server. Switch it off with NUXT_PUBLIC_USE_MOCK=false.
//
// It follows the API contract: POST /auth/login returns a token, every other route needs "Authorization: Bearer <token>"
// (401 without it), answers are camelCase JSON, and errors come back as { message, statusCode }.
import type { TableName } from '../types'
import { PRIMARY_KEYS, DEMO_PASSWORD } from '../../shared/constants'
import { fromApi, toApi } from '../utils/api'
import { readTable, writeTable, addLog, setToday, resetDb } from './db'
import { writers, fail } from './rules'

export { DEMO_PASSWORD }

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms))

type Options = { method?: string; body?: unknown; token?: string | null }

// POST /auth/login  { email, password }  ->  { accessToken, user }
function login(raw: unknown) {
  const b = (raw ?? {}) as Record<string, unknown>
  const email = String(b.email ?? '').trim().toLowerCase()
  const password = String(b.password ?? '')
  if (!email || !password) fail('Enter your email and password.', 400)

  const user = readTable('users').find(u => u.email.toLowerCase() === email)
  if (!user || password !== DEMO_PASSWORD) fail('Incorrect email or password. Check them and try again.', 401)
  if (!user!.is_active) fail('This account is inactive. Ask an Admin to reactivate it.', 403)

  const role = readTable('roles').find(r => r.role_id === user!.role_id)
  return toApi({
    access_token: `mock-jwt.${user!.user_id}.${Date.now()}`,
    user: { user_id: user!.user_id, full_name: user!.full_name, email: user!.email, role: { role_id: role?.role_id, role_name: role?.role_name } }
  })
}

// who sent the request? (a stand-in for the JWT check)
function whoIs(token?: string | null) {
  const id = Number(String(token ?? '').split('.')[1])
  const user = readTable('users').find(u => u.user_id === id && u.is_active)
  if (!token?.startsWith('mock-jwt.') || !user) fail('Unauthorized', 401)
  return user!.user_id
}

/** One request to the mock server. `path` is what you would call on the real API, e.g. "/equipment-categories/2". */
export async function mockFetch(path: string, opts: Options, ctx: { today: string }) {
  setToday(ctx.today)
  await sleep(120) // a little delay, like a real network

  const method = (opts.method ?? 'GET').toUpperCase()
  const [first = '', second] = path.replace(/^\/+/, '').split('/')

  if (first === 'auth' && second === 'login' && method === 'POST') return login(opts.body)

  const by = whoIs(opts.token)
  const table = first.replace(/-/g, '_') as TableName
  if (!Object.hasOwn(PRIMARY_KEYS, table)) fail(`Cannot ${method} /${path.replace(/^\/+/, '')}`, 404)

  const id = second === undefined ? undefined : Number(second)
  if (second !== undefined && !Number.isInteger(id)) fail('The id must be a number.', 400)

  if (method === 'GET') {
    const rows = readTable(table) as any[]
    if (id === undefined) return toApi(rows)
    const row = rows.find(r => r[PRIMARY_KEYS[table]] === id)
    return row ? toApi(row) : fail('Record not found.', 404)
  }

  const body = (fromApi(opts.body) ?? {}) as Record<string, unknown>

  if (method === 'POST' && id === undefined) {
    const create = writers[table]?.create
    if (!create) fail(`Adding to ${table} is not supported.`, 405)
    const { row, log } = await create!(body, by)
    addLog(by, log.entity_type, log.entity_id, log.action, log.details)
    return toApi(row)
  }

  if (method === 'PATCH' && id !== undefined) {
    const update = writers[table]?.update
    if (!update) fail(`Editing ${table} is not supported.`, 405)
    const { row, log } = await update!(id, body, by)
    addLog(by, log.entity_type, log.entity_id, log.action, log.details)
    return toApi(row)
  }

  // DELETE /users/:id deactivates the account (history is kept), like the real API
  if (method === 'DELETE' && table === 'users' && id !== undefined) {
    const users = readTable('users')
    const user = users.find(u => u.user_id === id) ?? fail('User not found.', 404)
    user.is_active = false
    writeTable('users', users)
    addLog(by, 'User', id, 'Deactivated user', user.full_name)
    return toApi(user)
  }

  return fail(`Cannot ${method} /${path.replace(/^\/+/, '')}`, 405)
}

/** the sample accounts (one per role) for the login page */
export function demoAccounts() {
  const users = readTable('users')
  return readTable('roles')
    .map(r => ({ role: r.role_name, email: users.find(u => u.role_id === r.role_id && u.is_active)?.email ?? '' }))
    .filter(a => a.email)
}

/** back to the starting sample data */
export const resetMock = resetDb
