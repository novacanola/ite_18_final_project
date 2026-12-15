import type { Tables, TableName, Inspection } from '~/types'
import { STATUSES, PRIMARY_KEYS } from '~~/shared/constants'

const TABLES = Object.keys(PRIMARY_KEYS) as TableName[]

const newestInspection = (a: Inspection, b: Inspection) =>
  b.inspection_date.localeCompare(a.inspection_date) || b.inspection_id - a.inspection_id

export const useMiningStore = defineStore('mining', () => {
  const { $api } = useNuxtApp()
  const today = useToday()

  const db = ref<Tables>(Object.fromEntries(TABLES.map(t => [t, []])) as unknown as Tables)
  const loading = ref(false)
  const error = ref('')
  const filters = reactive({
    equipmentSearch: '', equipmentSite: 0, equipmentStatus: 'All',
    inspectionSearch: '', inspectionResult: 'All', inspectionFrom: '', inspectionTo: '',
    maintenanceView: 'Schedule' as 'Schedule' | 'Records', maintenanceFrom: '', maintenanceTo: '',
    activityType: 'All', activityFrom: '', activityTo: ''
  })
  const pages = reactive<Record<string, number>>({})

  // ---- loading and saving ----
  async function loadAll() {
    loading.value = true
    error.value = ''
    try {
      // allSettled: a table the signed-in role may not read (403) just stays empty instead of breaking everything
      const results = await Promise.allSettled(TABLES.map(t => $api(routeOf(t))))
      if (results.every(r => r.status === 'rejected')) throw new Error('no table could be loaded')
      db.value = Object.fromEntries(TABLES.map((t, i) => {
        const r = results[i]!
        return [t, r.status === 'fulfilled' ? fromApi(r.value) : []]
      })) as unknown as Tables
    } catch {
      error.value = 'The data could not be loaded.'
    } finally {
      loading.value = false
    }
  }

  async function save(table: TableName, body: Record<string, unknown>, id?: number) {
    const row = await $api<Record<string, any>>(`${routeOf(table)}${id ? '/' + id : ''}`, {
      method: id ? 'PATCH' : 'POST', body: toApi(body)
    })
    await loadAll()
    return fromApi<Record<string, any>>(row)
  }

  // ---- joined names (following the foreign keys) ----
  const role = (id: number) => db.value.roles.find(r => r.role_id === id)
  const user = (id: number) => db.value.users.find(u => u.user_id === id)
  const site = (id: number) => db.value.mining_sites.find(s => s.site_id === id)
  const machine = (id: number) => db.value.equipment.find(e => e.equipment_id === id)
  const modelOf = (equipmentId: number) =>
    db.value.equipment_models.find(m => m.model_id === machine(equipmentId)?.model_id)
  const categoryOf = (equipmentId: number) =>
    db.value.equipment_categories.find(c => c.category_id === modelOf(equipmentId)?.category_id)

  const roleName = (id: number) => role(id)?.role_name ?? '—'
  const userName = (id: number) => user(id)?.full_name ?? '—'
  const siteName = (id: number) => site(id)?.site_name ?? '—'
  const categoryName = (equipmentId: number) => categoryOf(equipmentId)?.category_name ?? '—'
  const typeName = (id: number) => db.value.maintenance_types.find(t => t.maintenance_type_id === id)?.type_name ?? '—'

  const machineByCode = (code: string) => db.value.equipment.find(e => e.asset_code.toLowerCase() === code.toLowerCase())
  const currentAssignment = (equipmentId: number) =>
    db.value.equipment_assignments.find(a => a.equipment_id === equipmentId && !a.returned_at)

  // ---- lists ----
  const inspections = computed(() => [...db.value.inspection_records].sort(newestInspection))
  const inspectionsFor = (equipmentId: number) => inspections.value.filter(i => i.equipment_id === equipmentId)

  // A scheduled service whose date has passed counts as overdue
  const schedules = computed(() => db.value.maintenance_schedules
    .map(s => ({ ...s, status: s.status === 'Scheduled' && s.schedule_date < today ? 'Overdue' as const : s.status }))
    .sort((a, b) => a.schedule_date.localeCompare(b.schedule_date)))

  const records = computed(() => [...db.value.maintenance_records].sort((a, b) => b.maintenance_date.localeCompare(a.maintenance_date)))
  const overdue = computed(() => schedules.value.filter(s => s.status === 'Overdue'))

  const statusCounts = computed(() => STATUSES.map(status => ({
    status, count: db.value.equipment.filter(e => e.operational_status === status).length
  })))

  const needsAttention = computed(() => {
    const items: { tone: 'bad' | 'warn'; code: string; name: string; note: string }[] = []
    const add = (tone: 'bad' | 'warn', equipmentId: number, note: string) => {
      const m = machine(equipmentId)
      if (m) items.push({ tone, code: m.asset_code, name: m.equipment_name, note })
    }
    overdue.value.forEach(s => add('bad', s.equipment_id, `Maintenance overdue by ${daysBetween(s.schedule_date, today)} days`))
    db.value.equipment.forEach(e => {
      const last = inspectionsFor(e.equipment_id)[0]
      if (last?.result_status === 'Failed') add('bad', e.equipment_id, `Failed inspection on ${formatDate(last.inspection_date)}`)
    })
    schedules.value
      .filter(s => s.status === 'Scheduled' && daysBetween(today, s.schedule_date) <= 7)
      .forEach(s => add('warn', s.equipment_id, `Service due in ${daysBetween(today, s.schedule_date)} days`))
    return items
  })

  const filteredEquipment = computed(() => {
    const q = filters.equipmentSearch.trim().toLowerCase()
    return db.value.equipment.filter(e =>
      (filters.equipmentStatus === 'All' || e.operational_status === filters.equipmentStatus) &&
      (!filters.equipmentSite || e.site_id === filters.equipmentSite) &&
      (!q || `${e.asset_code} ${e.equipment_name} ${categoryName(e.equipment_id)}`.toLowerCase().includes(q)))
  })

  const filteredInspections = computed(() => {
    const q = filters.inspectionSearch.trim().toLowerCase()
    return inspections.value.filter(i => {
      const haystack = `${machine(i.equipment_id)?.asset_code} ${userName(i.inspected_by)} ${i.findings} ${i.recommendations}`.toLowerCase()
      return (filters.inspectionResult === 'All' || i.result_status === filters.inspectionResult) &&
        inRange(i.inspection_date, filters.inspectionFrom, filters.inspectionTo) && (!q || haystack.includes(q))
    })
  })

  const filteredSchedules = computed(() =>
    schedules.value.filter(s => inRange(s.schedule_date, filters.maintenanceFrom, filters.maintenanceTo)))

  const filteredRecords = computed(() =>
    records.value.filter(r => inRange(r.maintenance_date, filters.maintenanceFrom, filters.maintenanceTo)))

  const filteredLogs = computed(() => db.value.activity_logs
    .filter(l => (filters.activityType === 'All' || l.entity_type === filters.activityType) &&
      inRange(l.created_at, filters.activityFrom, filters.activityTo))
    .sort((a, b) => b.created_at.localeCompare(a.created_at) || b.log_id - a.log_id))

  return {
    db, loading, error, filters, pages, loadAll, save,
    role, user, site, machine, modelOf, categoryOf,
    roleName, userName, siteName, categoryName, typeName,
    machineByCode, currentAssignment,
    inspections, inspectionsFor, schedules, records, overdue, statusCounts, needsAttention,
    filteredEquipment, filteredInspections, filteredSchedules, filteredRecords, filteredLogs
  }
})