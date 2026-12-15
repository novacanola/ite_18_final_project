// Helpers that translate between the backend's JSON (camelCase, ISO dates) and the names this app uses (snake_case, plain dates).
// If Postman shows the backend already answers in snake_case, these still work – they just change nothing.

const toSnake = (s: string) => s.replace(/[A-Z]/g, c => '_' + c.toLowerCase())
const toCamel = (s: string) => s.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase())

function mapKeys(value: any, rename: (k: string) => string): any {
  if (Array.isArray(value)) return value.map(v => mapKeys(v, rename))
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [rename(k), mapKeys(v, rename)]))
  }
  return value
}

// Fix values the app compares as plain text or adds up
function tidy(value: any, key = ''): any {
  if (Array.isArray(value)) return value.map(v => tidy(v, key))
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, tidy(v, k)]))
  }
  // "2026-01-15T00:00:00.000Z" -> "2026-01-15" for date-only columns
  if (typeof value === 'string' && key.endsWith('_date')) return value.slice(0, 10)
  // decimals can arrive as text ("1250.50")
  if (key === 'cost' && value !== null && value !== '') return Number(value)
  return value
}

/** backend -> app */
export const fromApi = <T = any>(data: unknown): T => tidy(mapKeys(data, toSnake))

/** app -> backend */
export const toApi = (body: unknown) => mapKeys(body, toCamel)

/** table name -> route, e.g. equipment_categories -> /equipment-categories */
export const routeOf = (table: string) => '/' + table.replace(/_/g, '-')
