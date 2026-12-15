<script setup lang="ts">
const route = useRoute()
const store = useMiningStore()
const { can } = useCurrentUser()
const { open } = useDialog()

// the code in the address, e.g. /equipment/EXC-001
const machine = computed(() => store.machineByCode(String(route.params.code)))
const id = computed(() => machine.value?.equipment_id ?? 0)

const model = computed(() => store.modelOf(id.value))
const assignment = computed(() => store.currentAssignment(id.value))

// each list only shows rows of THIS machine
const inspections = computed(() => store.inspectionsFor(id.value))
const schedules = computed(() => store.schedules.filter(s => s.equipment_id === id.value))
const records = computed(() => store.records.filter(r => r.equipment_id === id.value))
const assignments = computed(() => store.db.equipment_assignments
  .filter(a => a.equipment_id === id.value)
  .sort((a, b) => b.assigned_at.localeCompare(a.assigned_at)))

const details = computed(() => !machine.value ? [] : [
  ['Asset code', machine.value.asset_code],
  ['Category', store.categoryName(id.value)],
  ['Model', model.value?.model_name ?? '—'],
  ['Manufacturer', model.value?.manufacturer ?? '—'],
  ['Serial number', machine.value.serial_number],
  ['Purchase date', formatDate(machine.value.purchase_date)],
  ['Site', store.siteName(machine.value.site_id)],
  ['Status', machine.value.operational_status],
  ['Condition', machine.value.condition_status],
  ['Assigned to', assignment.value ? store.userName(assignment.value.assigned_to_user_id) : 'Not assigned']
])

const inspectionColumns = [
  { key: 'date', label: 'Date' }, { key: 'by', label: 'Inspected by' }, { key: 'condition_status', label: 'Condition' },
  { key: 'findings', label: 'Findings' }, { key: 'result_status', label: 'Result' }, { key: 'view', label: '' }
]
const scheduleColumns = [
  { key: 'date', label: 'Planned date' }, { key: 'type', label: 'Type' }, { key: 'status', label: 'Status' }, { key: 'description', label: 'Description' }
]
const recordColumns = [
  { key: 'date', label: 'Date' }, { key: 'type', label: 'Type' }, { key: 'status', label: 'Status' },
  { key: 'description', label: 'Description' }, { key: 'cost', label: 'Cost' }, { key: 'by', label: 'Performed by' }
]
const assignmentColumns = [
  { key: 'assigned', label: 'Assigned' }, { key: 'to', label: 'Assigned to' }, { key: 'site', label: 'Site' },
  { key: 'returned', label: 'Returned' }, { key: 'notes', label: 'Notes' }
]
</script>

<template>
  <div>
    <template v-if="machine">
      <UiPageHeader
        :title="machine.equipment_name" :subtitle="`${machine.asset_code} · ${store.categoryName(id)}`"
        :crumbs="[{ label: 'Dashboard', to: '/' }, { label: 'Equipment' }, { label: machine.asset_code }]"
      >
        <button v-if="can('addEquipment')" class="btn" @click="open('equipment', id)">Edit</button>
        <button v-if="can('assign')" class="btn" @click="open('assign', id)">Assign</button>
        <button v-if="can('schedule')" class="btn" @click="open('schedule', id)">Schedule Maintenance</button>
        <button v-if="can('recordMaintenance')" class="btn" @click="open('record', undefined, id)">Record Maintenance</button>
        <button v-if="can('inspect')" class="btn btn-solid" @click="open('inspection', undefined, id)">+ Add Inspection</button>
      </UiPageHeader>

      <section class="card mb-5 flex flex-wrap items-start gap-6">
        <UiEquipmentTile :code="machine.asset_code" large />
        <dl class="grid flex-1 gap-x-8 gap-y-4 sm:grid-cols-2 xl:grid-cols-5">
          <div v-for="[label, value] in details" :key="label">
            <dt class="text-sm text-muted">{{ label }}</dt>
            <dd class="font-semibold">{{ value }}</dd>
          </div>
        </dl>
      </section>

      <section class="card mb-5">
        <h2 class="mb-2">Inspection history</h2>
        <UiDataTable
          :columns="inspectionColumns" :rows="inspections" row-key="inspection_id" caption="Inspection history"
          empty="No inspections yet for this equipment."
        >
          <template #date="{ row }">{{ formatDate(row.inspection_date) }}</template>
          <template #by="{ row }">{{ store.userName(row.inspected_by) }}</template>
          <template #condition_status="{ row }"><UiStatusBadge :label="row.condition_status" /></template>
          <template #result_status="{ row }"><UiStatusBadge :label="row.result_status" /></template>
          <template #view="{ row }">
            <NuxtLink :to="`/inspections/${row.inspection_id}`" class="underline underline-offset-4">View</NuxtLink>
          </template>
        </UiDataTable>
      </section>

      <div class="mb-5 grid items-start gap-5 xl:grid-cols-2">
        <section class="card min-w-0">
          <h2 class="mb-2">Maintenance schedule</h2>
          <UiDataTable :columns="scheduleColumns" :rows="schedules" row-key="schedule_id" caption="Maintenance schedule" empty="Nothing scheduled.">
            <template #date="{ row }">{{ formatDate(row.schedule_date) }}</template>
            <template #type="{ row }">{{ store.typeName(row.maintenance_type_id) }}</template>
            <template #status="{ row }"><UiStatusBadge :label="row.status" /></template>
          </UiDataTable>
        </section>

        <section class="card min-w-0">
          <h2 class="mb-2">Maintenance records</h2>
          <UiDataTable :columns="recordColumns" :rows="records" row-key="maintenance_id" caption="Maintenance records" empty="No maintenance done yet.">
            <template #date="{ row }">{{ formatDate(row.maintenance_date) }}</template>
            <template #type="{ row }">{{ store.typeName(row.maintenance_type_id) }}</template>
            <template #status="{ row }"><UiStatusBadge :label="row.status" /></template>
            <template #cost="{ row }">{{ formatPeso(row.cost) }}</template>
            <template #by="{ row }">{{ store.userName(row.performed_by) }}</template>
          </UiDataTable>
        </section>
      </div>

      <section class="card">
        <h2 class="mb-2">Assignment history</h2>
        <UiDataTable :columns="assignmentColumns" :rows="assignments" row-key="assignment_id" caption="Assignment history" empty="Never assigned.">
          <template #assigned="{ row }">{{ formatDate(row.assigned_at) }}</template>
          <template #to="{ row }">{{ store.userName(row.assigned_to_user_id) }}</template>
          <template #site="{ row }">{{ store.siteName(row.site_id) }}</template>
          <template #returned="{ row }">{{ row.returned_at ? formatDate(row.returned_at) : 'Still assigned' }}</template>
        </UiDataTable>
      </section>
    </template>

    <section v-else class="card mt-8 text-center">
      <h1>Not found</h1>
      <p class="my-3 text-lg text-muted">There is no equipment with the code "{{ route.params.code }}".</p>
      <NuxtLink to="/" class="btn btn-solid">Back to dashboard</NuxtLink>
    </section>
  </div>
</template>
