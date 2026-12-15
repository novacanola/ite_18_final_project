import type { H3Event } from 'h3'
import type { Tables, TableName } from '../../app/types'
import { PRIMARY_KEYS } from '../../shared/constants'
import { seed } from './seed'

export function tableName(event: H3Event): TableName {
  const name = getRouterParam(event, 'table') as string
  if (!Object.hasOwn(seed, name)) throw createError({ statusCode: 404, statusMessage: 'Unknown table' })
  return name as TableName
}

export async function readTable<T extends TableName>(name: T): Promise<Tables[T]> {
  const saved = await useStorage('db').getItem(name)
  return (saved ?? structuredClone(seed[name])) as Tables[T]
}

export async function writeTable<T extends TableName>(name: T, rows: Tables[T]) {
  await useStorage('db').setItem(name, rows as any)
}

export function nextId(table: TableName, rows: object[]) {
  const key = PRIMARY_KEYS[table]
  return Math.max(0, ...rows.map(r => (r as any)[key] as number)) + 1
}

export function today() {
  const demo = useRuntimeConfig().public.demoDate
  return demo || new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Manila' })
}

export async function addLog(user_id: number, entity_type: string, entity_id: number, action: string, details: string) {
  const logs = await readTable('activity_logs')
  logs.push({ log_id: nextId('activity_logs', logs), user_id, action, entity_type, entity_id, details, created_at: `${today()}T08:00:00+08:00` })
  await writeTable('activity_logs', logs)
}