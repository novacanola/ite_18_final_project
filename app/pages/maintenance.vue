<script setup lang="ts">
const store = useMiningStore()
const { can } = useCurrentUser()
const { open } = useDialog()
const f = store.filters

// go back to page 1 when the dates or the view change
watch(() => [f.maintenanceFrom, f.maintenanceTo, f.maintenanceView], () => { store.pages.schedules = 1; store.pages.records = 1 })

const scheduleColumns = [
  { key: 'equipment', label: 'Equipment' }, { key: 'date', label: 'Planned date' }, { key: 'type', label: 'Type' },
  { key: 'status', label: 'Status' }, { key: 'description', label: 'Description' }, { key: 'by', label: 'Created by' },
  { key: 'actions', label: 'Action' }
]
const recordColumns = [
  { key: 'equipment', label: 'Equipment' }, { key: 'date', label: 'Date' }, { key: 'type', label: 'Type' },
  { key: 'status', label: 'Status' }, { key: 'description', label: 'Description' },
  { key: 'cost', label: 'Cost' }, { key: 'by', label: 'Performed by' }, { key: 'actions', label: 'Action' }
]

// the cards at the top count everything, whatever the date filter says
const kpis = computed(() => [
  { label: 'Overdue', value: store.schedules.filter(s => s.status === 'Overdue').length, icon: 'warn', tone: 'bad' },
  { label: 'Scheduled', value: store.schedules.filter(s => s.status === 'Scheduled').length, icon: 'clock', tone: 'info' },
  { label: 'In progress', value: store.records.filter(r => r.status === 'In Progress').length, icon: 'tool', tone: 'warn' },
  { label: 'Completed', value: store.records.filter(r => r.status === 'Completed').length, icon: 'ok', tone: 'ok' }
])

const codeOf = (equipmentId: number) => store.machine(equipmentId)?.asset_code ?? ''
// work can be recorded for a service that is not done yet and has no record
const canRecordFor = (s: { schedule_id: number; status: string }) =>
  can('recordMaintenance') && s.status !== 'Completed' && !store.db.maintenance_records.some(r => r.schedule_id === s.schedule_id)
</script>

<template>
  <div>
    <UiPageHeader title="Maintenance" subtitle="Upcoming scheduled services and completed work" :crumbs="[{ label: 'Dashboard', to: '/' }, { label: 'Maintenance' }]">
      <div class="flex flex-wrap gap-2">
        <button v-if="can('recordMaintenance')" class="btn" @click="open('record')">+ Record Maintenance</button>
        <button v-if="can('schedule')" class="btn btn-solid" @click="open('schedule')">+ Schedule Maintenance</button>
      </div>
    </UiPageHeader>

    <section class="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Maintenance summary">
      <UiKpiCard v-for="k in kpis" :key="k.label" v-bind="k" />
    </section>

    <section class="card">
      <div class="mb-3 flex flex-wrap items-center justify-between gap-3">
      <div class="inline-flex rounded-full border-[1.5px] border-ink p-1" role="group" aria-label="Maintenance view">
        <button
          v-for="view in (['Schedule', 'Records'] as const)" :key="view" type="button"
          class="min-h-10 rounded-full px-5 transition"
          :class="store.filters.maintenanceView === view ? 'bg-brand text-white' : 'hover:bg-sand'"
          :aria-pressed="store.filters.maintenanceView === view" @click="store.filters.maintenanceView = view"
        >{{ view }}</button>
      </div>
      <UiDateRangeFilter v-model:from="f.maintenanceFrom" v-model:to="f.maintenanceTo" />
      </div>

      <UiDataTable
        v-if="store.filters.maintenanceView === 'Schedule'" key="schedule" :columns="scheduleColumns" :rows="store.filteredSchedules" empty="No scheduled services in this date range."
        row-key="schedule_id" caption="Maintenance schedule" page-key="schedules" flash-table="maintenance_schedules"
      >
        <template #equipment="{ row }"><UiEquipmentLink :id="row.equipment_id" /></template>
        <template #date="{ row }">{{ formatDate(row.schedule_date) }}</template>
        <template #type="{ row }">{{ store.typeName(row.maintenance_type_id) }}</template>
        <template #status="{ row }"><UiStatusBadge :label="row.status" /></template>
        <template #by="{ row }">{{ store.userName(row.created_by) }}</template>
        <template #actions="{ row }">
          <button v-if="canRecordFor(row)" type="button" :aria-label="`Record work for ${codeOf(row.equipment_id)}`" class="underline underline-offset-4" @click="open('record', undefined, row.equipment_id, row.schedule_id)">Record work</button>
        </template>
      </UiDataTable>

      <UiDataTable
        v-else key="records" :columns="recordColumns" :rows="store.filteredRecords" empty="No maintenance records in this date range." row-key="maintenance_id"
        caption="Maintenance records" page-key="records" flash-table="maintenance_records"
      >
        <template #equipment="{ row }"><UiEquipmentLink :id="row.equipment_id" /></template>
        <template #date="{ row }">{{ formatDate(row.maintenance_date) }}</template>
        <template #type="{ row }">{{ store.typeName(row.maintenance_type_id) }}</template>
        <template #status="{ row }"><UiStatusBadge :label="row.status" /></template>
        <template #cost="{ row }">{{ formatPeso(row.cost) }}</template>
        <template #by="{ row }">{{ store.userName(row.performed_by) }}</template>
        <template #actions="{ row }">
          <button v-if="can('recordMaintenance')" type="button" :aria-label="`Edit maintenance record of ${codeOf(row.equipment_id)}`" class="grid size-11 place-items-center rounded-full hover:bg-sand" @click="open('record', row.maintenance_id)"><UiAppIcon name="edit" /></button>
        </template>
      </UiDataTable>
    </section>
  </div>
</template>
