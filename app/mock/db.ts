// The mock "database": lives in the browser (saved in localStorage so your changes survive a refresh).
import type { Tables, TableName } from '../types'
import { PRIMARY_KEYS } from '../../shared/constants'
import { seed } from './seed'

const KEY = 'minex_mock_db_v1'
let cache: Tables | null = null
let todayValue = ''

export const setToday = (d: string) => { todayValue = d }
export const today = () => todayValue || new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Manila' })

const storage = () => {
  try { return typeof localStorage === 'undefined' ? null : localStorage } catch { return null }
}

function load(): Tables {
  if (cache) return cache
  try {
    const saved = storage()?.getItem(KEY)
    if (saved) cache = JSON.parse(saved) as Tables
  } catch { /* unreadable save: start from the sample data */ }
  cache ??= structuredClone(seed)
  return cache
}

const persist = () => {
  try { storage()?.setItem(KEY, JSON.stringify(cache)) } catch { /* storage full or blocked: keep working in memory */ }
}

export function readTable<T extends TableName>(name: T): Tables[T] {
  return structuredClone(load()[name]) as Tables[T]
}

export function writeTable<T extends TableName>(name: T, rows: Tables[T]) {
  load()[name] = rows
  persist()
}

export function nextId(table: TableName, rows: object[]) {
  const key = PRIMARY_KEYS[table]
  return Math.max(0, ...rows.map(r => (r as any)[key] as number)) + 1
}

export function addLog(user_id: number, entity_type: string, entity_id: number, action: string, details: string) {
  const logs = readTable('activity_logs')
  logs.push({ log_id: nextId('activity_logs', logs), user_id, action, entity_type, entity_id, details, created_at: `${today()}T08:00:00+08:00` })
  writeTable('activity_logs', logs)
}

/** back to the starting sample data */
export function resetDb() {
  cache = null
  try { storage()?.removeItem(KEY) } catch { /* ignore */ }
}
