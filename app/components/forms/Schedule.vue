<script setup lang="ts">
const store = useMiningStore()
const { dialog } = useDialog()
const today = useToday()

// opened from an equipment page: that machine is already chosen
const v = reactive({
  equipment_id: String(dialog.value?.id ?? ''),
  maintenance_type: '',
  schedule_date: '',
  description: ''
})
const { errors, busy, formError, check, send, goToRow, close } = useFormDialog(v)

const typeNames = store.db.maintenance_types.map(t => t.type_name)

async function submit() {
  const found: Record<string, string> = {}
  if (!v.equipment_id) found.equipment_id = 'Choose the equipment to service.'
  if (!v.maintenance_type) found.maintenance_type = 'Choose a maintenance type.'
  if (!v.schedule_date) found.schedule_date = 'Pick a planned date.'
  else if (v.schedule_date < today) found.schedule_date = 'Pick today or a later date.'
  if (!v.description.trim()) found.description = 'Describe the work to be done.'
  if (!check(found)) return

  const type = store.db.maintenance_types.find(t => t.type_name === v.maintenance_type)
  const code = store.machine(Number(v.equipment_id))?.asset_code
  const row = await send('maintenance_schedules', {
    equipment_id: Number(v.equipment_id), maintenance_type_id: type?.maintenance_type_id,
    schedule_date: v.schedule_date, description: v.description.trim()
  }, undefined, `Maintenance scheduled for ${code}`)
  if (!row) return

  // show the new schedule on the Maintenance page
  const f = store.filters
  f.maintenanceView = 'Schedule'; f.maintenanceFrom = ''; f.maintenanceTo = ''
  goToRow('schedules', store.schedules, s => s.schedule_id === row.schedule_id)
}
</script>

<template>
  <UiModal
    title="Schedule Maintenance" subtitle="Plan a service before it becomes overdue" submit-label="Schedule Maintenance"
    form-title="Schedule details" aside-title="Equipment information (auto-filled)"
    :busy="busy" :error="formError" @submit="submit" @close="close"
  >
    <UiField v-slot="a" name="equipment_id" label="Equipment" required :error="errors.equipment_id">
      <select v-bind="a" v-model="v.equipment_id">
        <option value="">Select equipment</option>
        <option v-for="e in store.db.equipment" :key="e.equipment_id" :value="String(e.equipment_id)">{{ e.asset_code }} · {{ e.equipment_name }}</option>
      </select>
    </UiField>
    <UiField name="maintenance_type" label="Maintenance type" required group :error="errors.maintenance_type">
      <UiChoiceGroup v-model="v.maintenance_type" :options="typeNames" />
    </UiField>
    <UiField v-slot="a" name="schedule_date" label="Planned date" required :error="errors.schedule_date">
      <input v-bind="a" v-model="v.schedule_date" type="date" :min="today">
    </UiField>
    <UiField v-slot="a" name="description" label="Description" required :error="errors.description" :count="`${v.description.length}/500`">
      <textarea v-bind="a" v-model="v.description" maxlength="500" placeholder="What needs to be done?" />
    </UiField>

    <template #aside><FormsEquipmentInfo :equipment-id="Number(v.equipment_id) || null" kind="maintenance" /></template>
  </UiModal>
</template>
