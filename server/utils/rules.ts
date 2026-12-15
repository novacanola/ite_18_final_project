// The "backend" rules of the sample server: check what the forms send, save it, and report what happened.
// Your real backend does the same job; keep these checks in mind when you connect to it.
import type { H3Event } from 'h3'
import type { Equipment, Inspection, Schedule, User, Assignment, MaintenanceRecord, Site, Category } from '../../app/types'
import { STATUSES, CONDITIONS, RESULTS, SITE_STATUSES, RECORD_STATUSES } from '../../shared/constants'
import { readTable, writeTable, nextId, today } from './db'

type Body = Record<string, unknown>
type Saved<T> = { row: T; log: { entity_type: string; entity_id: number; action: string; details: string } }

const fail = (message: string, statusCode = 422): never => { throw createError({ statusCode, message }) }
const now = () => `${today()}T08:00:00+08:00`

// ---- small checkers ----
const text = (v: unknown, label: string, max: number, required = false) => {
  const s = (v == null ? '' : String(v)).trim()
  if (required && !s) fail(`${label} is required.`)
  if (s.length > max) fail(`${label} must be ${max} characters or fewer.`)
  return s
}
const oneOf = <T extends string>(v: unknown, list: readonly T[], label: string): T =>
  list.includes(v as T) ? (v as T) : fail(`${label} must be one of: ${list.join(', ')}.`)
const pick = <T extends object>(v: unknown, rows: T[], key: keyof T, label: string): T =>
  rows.find(r => r[key] === Number(v)) ?? fail(`${label} was not found.`)
const day = (v: unknown, label: string, required = true) => {
  const s = text(v, label, 10, required)
  if (!s) return ''
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s) || Number.isNaN(Date.parse(s)) || new Date(`${s}T00:00:00Z`).toISOString().slice(0, 10) !== s) fail(`${label} must be a valid date.`)
  return s
}

// who is signed in (the sample login keeps the user id in a cookie); saving needs a signed-in, active user
export async function actorId(event: H3Event) {
  const id = Number(getCookie(event, 'minex_user'))
  const users = await readTable('users')
  const user = users.find(u => u.user_id === id && u.is_active)
  return user?.user_id ?? fail('Please sign in first.', 401)
}

// ---- equipment ----
async function saveEquipment(b: Body, id?: number): Promise<Saved<Equipment>> {
  const [list, sites, categories, models] = await Promise.all([
    readTable('equipment'), readTable('mining_sites'), readTable('equipment_categories'), readTable('equipment_models')
  ])
  const old = id ? list.find(e => e.equipment_id === id) ?? fail('Equipment was not found.', 404) : undefined
  const others = list.filter(e => e.equipment_id !== id)

  const asset_code = text(b.asset_code, 'Asset code', 50, true)
  if (others.some(e => e.asset_code.toLowerCase() === asset_code.toLowerCase())) fail('That asset code is already used.')
  const equipment_name = text(b.equipment_name, 'Equipment name', 150, true)
  const category = pick(b.category_id, categories, 'category_id', 'Category')
  const site = pick(b.site_id, sites, 'site_id', 'Mining site')
  if (site.site_status !== 'Active' && site.site_id !== old?.site_id) fail('Choose an active mining site.')
  const serial_number = text(b.serial_number, 'Serial number', 100)
  if (serial_number && others.some(e => e.serial_number.toLowerCase() === serial_number.toLowerCase())) fail('That serial number is already registered.')
  const purchase_date = day(b.purchase_date, 'Purchase date', false)
  if (purchase_date > today()) fail('The purchase date cannot be in the future.')

  // a machine points to a model (category + manufacturer + model name); reuse it or create it
  const manufacturer = text(b.manufacturer, 'Manufacturer', 80)
  const model_name = text(b.model_name, 'Model', 100) || 'Generic'
  let model = models.find(m => m.category_id === category.category_id
    && m.manufacturer.toLowerCase() === manufacturer.toLowerCase() && m.model_name.toLowerCase() === model_name.toLowerCase())
  if (!model) {
    model = { model_id: nextId('equipment_models', models), category_id: category.category_id, model_name, manufacturer, description: '', created_at: now() }
    models.push(model)
    await writeTable('equipment_models', models)
  }

  const row: Equipment = {
    equipment_id: old?.equipment_id ?? nextId('equipment', list), asset_code, equipment_name,
    model_id: model.model_id, site_id: site.site_id, serial_number, purchase_date,
    operational_status: oneOf(b.operational_status, STATUSES, 'Operational status'),
    condition_status: oneOf(b.condition_status, CONDITIONS, 'Condition'),
    created_at: old?.created_at ?? now(), updated_at: now()
  }
  if (old) Object.assign(old, row); else list.push(row)
  await writeTable('equipment', list)
  return { row, log: { entity_type: 'Equipment', entity_id: row.equipment_id, action: old ? 'Updated equipment' : 'Added equipment', details: `${asset_code} · ${equipment_name}` } }
}

// ---- inspections ----
async function saveInspection(b: Body, id?: number): Promise<Saved<Inspection>> {
  const [list, equipment, users] = await Promise.all([readTable('inspection_records'), readTable('equipment'), readTable('users')])
  const old = id ? list.find(i => i.inspection_id === id) ?? fail('Inspection was not found.', 404) : undefined

  const machine = pick(b.equipment_id, equipment, 'equipment_id', 'Equipment')
  const inspector = pick(b.inspected_by, users, 'user_id', 'Inspector')
  if (!inspector.is_active && inspector.user_id !== old?.inspected_by) fail('Choose an active inspector.')
  const inspection_date = day(b.inspection_date, 'Inspection date')
  if (inspection_date > today()) fail('The inspection date cannot be in the future.')
  const findings = text(b.findings, 'Findings', 500, true)

  const row: Inspection = {
    inspection_id: old?.inspection_id ?? nextId('inspection_records', list), equipment_id: machine.equipment_id,
    inspected_by: inspector.user_id, inspection_date,
    condition_status: oneOf(b.condition_status, CONDITIONS, 'Condition'), findings,
    recommendations: text(b.recommendations, 'Recommendations', 500),
    result_status: oneOf(b.result_status, RESULTS, 'Result'), created_at: old?.created_at ?? now()
  }
  if (old) Object.assign(old, row); else list.push(row)
  await writeTable('inspection_records', list)
  return { row, log: { entity_type: 'Inspection', entity_id: row.inspection_id, action: old ? 'Updated inspection' : 'Recorded inspection', details: `${machine.asset_code} · ${findings}` } }
}

// ---- maintenance schedule (new only) ----
async function addSchedule(b: Body, by: number): Promise<Saved<Schedule>> {
  const [list, equipment, types] = await Promise.all([readTable('maintenance_schedules'), readTable('equipment'), readTable('maintenance_types')])
  const machine = pick(b.equipment_id, equipment, 'equipment_id', 'Equipment')
  const type = pick(b.maintenance_type_id, types, 'maintenance_type_id', 'Maintenance type')
  const schedule_date = day(b.schedule_date, 'Planned date')
  if (schedule_date < today()) fail('Pick today or a later date.')
  const description = text(b.description, 'Description', 500, true)

  const row: Schedule = {
    schedule_id: nextId('maintenance_schedules', list), equipment_id: machine.equipment_id, maintenance_type_id: type.maintenance_type_id,
    schedule_date, description, status: 'Scheduled', created_by: by, created_at: now()
  }
  list.push(row)
  await writeTable('maintenance_schedules', list)
  return { row, log: { entity_type: 'Maintenance', entity_id: row.schedule_id, action: 'Scheduled maintenance', details: `${machine.asset_code} · ${description}` } }
}

// ---- assignment (new only): also marks the machine "In Use" and moves it to the site ----
async function addAssignment(b: Body, by: number): Promise<Saved<Assignment>> {
  const [list, equipment, users, sites] = await Promise.all([
    readTable('equipment_assignments'), readTable('equipment'), readTable('users'), readTable('mining_sites')
  ])
  const machine = pick(b.equipment_id, equipment, 'equipment_id', 'Equipment')
  const person = pick(b.assigned_to_user_id, users, 'user_id', 'Person')
  if (!person.is_active) fail('Choose an active user.')
  const site = pick(b.site_id, sites, 'site_id', 'Mining site')
  if (site.site_status !== 'Active') fail('Choose an active mining site.')
  const date = day(b.assigned_at, 'Assigned on')
  if (date > today()) fail('The assignment date cannot be in the future.')
  if (machine.operational_status !== 'Available') fail(`${machine.equipment_name} is ${machine.operational_status.toLowerCase()}, so it can't be assigned right now.`)

  const row: Assignment = {
    assignment_id: nextId('equipment_assignments', list), equipment_id: machine.equipment_id, site_id: site.site_id,
    assigned_by: by, assigned_to_user_id: person.user_id, assigned_at: `${date}T08:00:00+08:00`, returned_at: null,
    notes: text(b.notes, 'Notes', 500)
  }
  list.push(row)
  machine.operational_status = 'In Use'
  machine.site_id = site.site_id
  machine.updated_at = now()
  await writeTable('equipment_assignments', list)
  await writeTable('equipment', equipment)
  return { row, log: { entity_type: 'Equipment', entity_id: machine.equipment_id, action: 'Assigned equipment', details: `${machine.asset_code} · ${person.full_name}` } }
}

// ---- users ----
async function saveUser(b: Body, id?: number): Promise<Saved<User>> {
  const [list, roles] = await Promise.all([readTable('users'), readTable('roles')])
  const old = id ? list.find(u => u.user_id === id) ?? fail('User was not found.', 404) : undefined

  const full_name = text(b.full_name, 'Full name', 120, true)
  const email = text(b.email, 'Email', 150, true)
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) fail('Enter a valid email, like name@example.com.')
  if (list.some(u => u.user_id !== id && u.email.toLowerCase() === email.toLowerCase())) fail('That email already has an account.')
  const role = pick(b.role_id, roles, 'role_id', 'Role')
  if (typeof b.is_active !== 'boolean') fail('Account status is required.')

  const row: User = {
    user_id: old?.user_id ?? nextId('users', list), role_id: role.role_id, full_name, email,
    is_active: b.is_active as boolean, created_at: old?.created_at ?? now(), updated_at: now()
  }
  if (old) Object.assign(old, row); else list.push(row)
  await writeTable('users', list)
  return { row, log: { entity_type: 'User', entity_id: row.user_id, action: old ? 'Updated user' : 'Added user', details: `${full_name} · ${role.role_name}` } }
}

// ---- maintenance records (work that was done or is in progress) ----
async function saveRecord(b: Body, id?: number): Promise<Saved<MaintenanceRecord>> {
  const [list, equipment, users, types, schedules] = await Promise.all([
    readTable('maintenance_records'), readTable('equipment'), readTable('users'), readTable('maintenance_types'), readTable('maintenance_schedules')
  ])
  const old = id ? list.find(r => r.maintenance_id === id) ?? fail('Maintenance record was not found.', 404) : undefined
  const oldStatus = old?.status // remembered now, because saving below overwrites the old row

  // a saved record keeps its machine and its scheduled service
  const machine = pick(old?.equipment_id ?? b.equipment_id, equipment, 'equipment_id', 'Equipment')
  const type = pick(b.maintenance_type_id, types, 'maintenance_type_id', 'Maintenance type')
  const worker = pick(b.performed_by, users, 'user_id', 'Person')
  if (!worker.is_active && worker.user_id !== old?.performed_by) fail('Choose an active user.')
  const maintenance_date = day(b.maintenance_date, 'Date')
  if (maintenance_date > today()) fail('The date cannot be in the future.')
  const status = oneOf(b.status, RECORD_STATUSES, 'Status')
  const description = text(b.description, 'Description', 500, true)

  let cost: number | null = null
  if (b.cost !== null && b.cost !== undefined && b.cost !== '') {
    cost = Math.round(Number(b.cost) * 100) / 100
    if (!Number.isFinite(cost) || cost < 0 || cost > 99999999.99) fail('Enter a valid cost, like 18500 or 18500.50.')
  }

  let schedule: Schedule | undefined
  const scheduleId = old ? old.schedule_id : (b.schedule_id ?? null)
  if (scheduleId !== null && scheduleId !== undefined && scheduleId !== '') {
    schedule = pick(scheduleId, schedules, 'schedule_id', 'Scheduled service')
    if (schedule.equipment_id !== machine.equipment_id) fail('That scheduled service belongs to different equipment.')
    if (!old && (schedule.status === 'Completed' || list.some(r => r.schedule_id === schedule!.schedule_id))) fail('This scheduled service already has a record.')
  }

  const row: MaintenanceRecord = {
    maintenance_id: old?.maintenance_id ?? nextId('maintenance_records', list), equipment_id: machine.equipment_id,
    performed_by: worker.user_id, schedule_id: schedule?.schedule_id ?? null, maintenance_type_id: type.maintenance_type_id,
    description, maintenance_date, cost, status, created_at: old?.created_at ?? now()
  }
  if (old) Object.assign(old, row); else list.push(row)
  await writeTable('maintenance_records', list)

  // the scheduled service is done once its work is Completed (and open again if that is undone)
  if (schedule) {
    const done = status === 'Completed'
    if (done && schedule.status !== 'Completed') { schedule.status = 'Completed'; await writeTable('maintenance_schedules', schedules) }
    else if (!done && schedule.status === 'Completed') { schedule.status = 'Scheduled'; await writeTable('maintenance_schedules', schedules) }
  }
  // work in progress takes the machine out of service for a while; finished work puts it back
  const before = machine.operational_status
  if (status === 'In Progress' && (before === 'Available' || before === 'In Use')) machine.operational_status = 'Under Maintenance'
  if (status === 'Completed' && before === 'Under Maintenance') machine.operational_status = 'Available'
  if (machine.operational_status !== before) { machine.updated_at = now(); await writeTable('equipment', equipment) }

  const action = status === 'Completed' && oldStatus !== 'Completed' ? 'Completed maintenance'
    : !old ? 'Started maintenance' : 'Updated maintenance'
  return { row, log: { entity_type: 'Maintenance', entity_id: row.maintenance_id, action, details: `${machine.asset_code} · ${description}` } }
}

// ---- mining sites ----
async function saveSite(b: Body, id?: number): Promise<Saved<Site>> {
  const list = await readTable('mining_sites')
  const old = id ? list.find(s => s.site_id === id) ?? fail('Site was not found.', 404) : undefined
  const site_name = text(b.site_name, 'Site name', 150, true)
  if (list.some(s => s.site_id !== id && s.site_name.toLowerCase() === site_name.toLowerCase())) fail('A site with that name already exists.')

  const row: Site = {
    site_id: old?.site_id ?? nextId('mining_sites', list), site_name,
    location_description: text(b.location_description, 'Location', 500),
    site_status: oneOf(b.site_status, SITE_STATUSES, 'Status'), created_at: old?.created_at ?? now()
  }
  if (old) Object.assign(old, row); else list.push(row)
  await writeTable('mining_sites', list)
  return { row, log: { entity_type: 'Site', entity_id: row.site_id, action: old ? 'Updated site' : 'Added site', details: `${site_name} · ${row.site_status}` } }
}

// ---- equipment categories ----
async function saveCategory(b: Body, id?: number): Promise<Saved<Category>> {
  const list = await readTable('equipment_categories')
  const old = id ? list.find(c => c.category_id === id) ?? fail('Category was not found.', 404) : undefined
  const category_name = text(b.category_name, 'Category name', 100, true)
  if (list.some(c => c.category_id !== id && c.category_name.toLowerCase() === category_name.toLowerCase())) fail('A category with that name already exists.')

  const row: Category = {
    category_id: old?.category_id ?? nextId('equipment_categories', list), category_name,
    description: text(b.description, 'Description', 500), created_at: old?.created_at ?? now()
  }
  if (old) Object.assign(old, row); else list.push(row)
  await writeTable('equipment_categories', list)
  return { row, log: { entity_type: 'Category', entity_id: row.category_id, action: old ? 'Updated category' : 'Added category', details: category_name } }
}

// which tables can be added to (create) or changed (update)
export const writers: Record<string, {
  create?: (b: Body, by: number) => Promise<Saved<any>>
  update?: (id: number, b: Body, by: number) => Promise<Saved<any>>
}> = {
  equipment: { create: b => saveEquipment(b), update: (id, b) => saveEquipment(b, id) },
  inspection_records: { create: b => saveInspection(b), update: (id, b) => saveInspection(b, id) },
  maintenance_schedules: { create: (b, by) => addSchedule(b, by) },
  equipment_assignments: { create: (b, by) => addAssignment(b, by) },
  users: { create: b => saveUser(b), update: (id, b) => saveUser(b, id) },
  maintenance_records: { create: b => saveRecord(b), update: (id, b) => saveRecord(b, id) },
  mining_sites: { create: b => saveSite(b), update: (id, b) => saveSite(b, id) },
  equipment_categories: { create: b => saveCategory(b), update: (id, b) => saveCategory(b, id) }
}
