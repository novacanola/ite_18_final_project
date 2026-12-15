<script setup lang="ts">
import { RECORD_STATUSES } from '~~/shared/constants'

const store = useMiningStore()
const { dialog } = useDialog()
const { user } = useCurrentUser()
const today = useToday()

// opened with an id = editing that record; opened with a scheduleId = recording the work for that scheduled service
const editing = store.db.maintenance_records.find(r => r.maintenance_id === dialog.value?.id)
const schedule = store.db.maintenance_schedules.find(s => s.schedule_id === (editing?.schedule_id ?? dialog.value?.scheduleId))
const typeName = (id?: number) => store.db.maintenance_types.find(t => t.maintenance_type_id === id)?.type_name ?? ''

const v = reactive({
  equipment_id: String(editing?.equipment_id ?? schedule?.equipment_id ?? dialog.value?.equipmentId ?? ''),
  maintenance_type: typeName(editing?.maintenance_type_id ?? schedule?.maintenance_type_id),
  maintenance_date: editing?.maintenance_date ?? today,
  status: editing?.status ?? 'Completed',
  performed_by: String(editing?.performed_by ?? user.value?.user_id ?? ''),
  description: editing?.description ?? schedule?.description ?? '',
  cost: editing?.cost != null ? String(editing.cost) : ''
})
const { errors, busy, formError, check, send, goToRow, close } = useFormDialog(v)

const typeNames = store.db.maintenance_types.map(t => t.type_name)
const workers = store.db.users.filter(u => u.is_active || u.user_id === editing?.performed_by)
const machineLocked = !!(editing || schedule) // the machine comes from the record or the scheduled service

async function submit() {
  const found: Record<string, string> = {}
  const cost = String(v.cost ?? '').trim() // a number box hands back a number once something is typed
  if (!v.equipment_id) found.equipment_id = 'Choose the equipment that was serviced.'
  if (!v.maintenance_type) found.maintenance_type = 'Choose a maintenance type.'
  if (!v.maintenance_date || v.maintenance_date > today) found.maintenance_date = 'Pick a date that is today or earlier.'
  if (!v.performed_by) found.performed_by = 'Choose who did the work.'
  if (!v.description.trim()) found.description = 'Describe the work that was done.'
  if (cost && (!Number.isFinite(Number(cost)) || Number(cost) < 0)) found.cost = 'Enter a valid cost, like 18500 or 18500.50.'
  if (!check(found)) return

  const type = store.db.maintenance_types.find(t => t.type_name === v.maintenance_type)
  const code = store.machine(Number(v.equipment_id))?.asset_code
  const row = await send('maintenance_records', {
    equipment_id: Number(v.equipment_id), schedule_id: schedule?.schedule_id ?? null, maintenance_type_id: type?.maintenance_type_id,
    maintenance_date: v.maintenance_date, status: v.status, performed_by: Number(v.performed_by),
    description: v.description.trim(), cost: cost === '' ? null : Number(cost)
  }, editing?.maintenance_id, editing ? `Maintenance record updated for ${code}` : `Maintenance recorded for ${code}`)
  if (!row) return

  // show the saved record on the Records tab
  const f = store.filters
  f.maintenanceView = 'Records'
  if (!store.filteredRecords.some(r => r.maintenance_id === row.maintenance_id)) { f.maintenanceFrom = ''; f.maintenanceTo = '' }
  goToRow('records', store.filteredRecords, r => r.maintenance_id === row.maintenance_id)
}
</script>

<template>
  <UiModal
    :title="editing ? 'Edit Maintenance Record' : 'Record Maintenance'"
    :subtitle="editing ? 'Update the work that was done' : 'Log work that was done or is in progress'"
    :submit-label="editing ? 'Save Changes' : 'Save Record'"
    form-title="Work details" aside-title="Equipment information (auto-filled)"
    :busy="busy" :error="formError" @submit="submit" @close="close"
  >
    <UiField v-slot="a" name="equipment_id" label="Equipment" required :error="errors.equipment_id">
      <select v-bind="a" v-model="v.equipment_id" :disabled="machineLocked">
        <option value="">Select equipment</option>
        <option v-for="e in store.db.equipment" :key="e.equipment_id" :value="String(e.equipment_id)">{{ e.asset_code }} · {{ e.equipment_name }}</option>
      </select>
    </UiField>

    <UiField name="maintenance_type" label="Maintenance type" required group :error="errors.maintenance_type">
      <UiChoiceGroup v-model="v.maintenance_type" :options="typeNames" />
    </UiField>

    <div class="grid gap-x-4 sm:grid-cols-2">
      <UiField v-slot="a" name="maintenance_date" label="Date of work" required :error="errors.maintenance_date">
        <input v-bind="a" v-model="v.maintenance_date" type="date" :max="today">
      </UiField>
      <UiField v-slot="a" name="performed_by" label="Performed by" required :error="errors.performed_by">
        <select v-bind="a" v-model="v.performed_by">
          <option value="">Select</option>
          <option v-for="u in workers" :key="u.user_id" :value="String(u.user_id)">{{ u.full_name }}</option>
        </select>
      </UiField>
    </div>

    <UiField name="status" label="Status" required group>
      <UiChoiceGroup v-model="v.status" :options="RECORD_STATUSES" />
    </UiField>

    <UiField v-slot="a" name="description" label="Description" required :error="errors.description" :count="`${v.description.length}/500`">
      <textarea v-bind="a" v-model="v.description" maxlength="500" placeholder="What was done?" />
    </UiField>

    <UiField v-slot="a" name="cost" label="Cost (₱)" :error="errors.cost">
      <input v-bind="a" v-model="v.cost" type="number" min="0" step="0.01" inputmode="decimal" placeholder="Leave blank if not billed yet">
    </UiField>

    <template #aside>
      <FormsEquipmentInfo :equipment-id="Number(v.equipment_id) || null" kind="maintenance" />
      <div v-if="schedule" class="mt-4 rounded-2xl bg-paper p-4">
        <p class="font-semibold">Scheduled service</p>
        <p>{{ formatDate(schedule.schedule_date) }} · {{ typeName(schedule.maintenance_type_id) }}</p>
        <p class="text-muted">{{ schedule.description }}</p>
      </div>
      <p class="mt-4 text-muted">
        <template v-if="v.status === 'In Progress'">In Progress moves an available machine to Under Maintenance.</template>
        <template v-else>Completed returns an Under Maintenance machine to Available<template v-if="schedule"> and marks the scheduled service as completed</template>.</template>
      </p>
    </template>
  </UiModal>
</template>
