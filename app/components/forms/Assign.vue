<script setup lang="ts">
const store = useMiningStore()
const { dialog } = useDialog()
const today = useToday()

// opened from an equipment page, so the machine is already chosen (and locked)
const machine = store.db.equipment.find(e => e.equipment_id === dialog.value?.id)

const v = reactive({
  equipment_id: String(machine?.equipment_id ?? ''),
  assigned_to_user_id: '',
  site_id: String(machine?.site_id ?? ''),
  assigned_at: today
})
const { errors, busy, formError, check, send, close } = useFormDialog(v)

const sites = store.db.mining_sites.filter(s => s.site_status === 'Active')
const users = store.db.users.filter(u => u.is_active)

// a machine that is busy, broken or in service cannot be handed out
const blocked = computed(() => machine && machine.operational_status !== 'Available'
  ? `${machine.equipment_name} is ${machine.operational_status.toLowerCase()}, so it can't be assigned right now.` : '')

async function submit() {
  const found: Record<string, string> = {}
  if (!v.assigned_to_user_id) found.assigned_to_user_id = 'Choose who receives the machine.'
  if (!v.site_id) found.site_id = 'Choose an active mining site.'
  if (!v.assigned_at) found.assigned_at = 'Pick the assignment date.'
  else if (v.assigned_at > today) found.assigned_at = 'The assignment date cannot be in the future.'
  if (!check(found) || !machine) return

  await send('equipment_assignments', {
    equipment_id: machine.equipment_id, assigned_to_user_id: Number(v.assigned_to_user_id),
    site_id: Number(v.site_id), assigned_at: v.assigned_at
  }, undefined, `${machine.equipment_name} assigned to ${store.userName(Number(v.assigned_to_user_id))}`)
}
</script>

<template>
  <UiModal
    title="Assign Equipment" subtitle="Give this machine to someone for a site" submit-label="Assign Equipment"
    form-title="Assignment details" aside-title="Equipment information (auto-filled)"
    :busy="busy" :blocked="!!blocked" :error="formError" @submit="submit" @close="close"
  >
    <UiField v-slot="a" name="equipment_id" label="Equipment" required>
      <select v-bind="a" v-model="v.equipment_id" disabled>
        <option v-for="e in store.db.equipment" :key="e.equipment_id" :value="String(e.equipment_id)">{{ e.asset_code }} · {{ e.equipment_name }}</option>
      </select>
    </UiField>
    <UiField v-slot="a" name="assigned_to_user_id" label="Assigned to" required :error="errors.assigned_to_user_id">
      <select v-bind="a" v-model="v.assigned_to_user_id">
        <option value="">Select</option>
        <option v-for="u in users" :key="u.user_id" :value="String(u.user_id)">{{ u.full_name }}</option>
      </select>
    </UiField>
    <UiField v-slot="a" name="site_id" label="Mining site" required :error="errors.site_id">
      <select v-bind="a" v-model="v.site_id">
        <option value="">Select</option>
        <option v-for="s in sites" :key="s.site_id" :value="String(s.site_id)">{{ s.site_name }}</option>
      </select>
    </UiField>
    <UiField v-slot="a" name="assigned_at" label="Assigned on" required :error="errors.assigned_at">
      <input v-bind="a" v-model="v.assigned_at" type="date" :max="today">
    </UiField>

    <template #aside>
      <FormsEquipmentInfo :equipment-id="Number(v.equipment_id) || null" kind="assign" />
      <p v-if="blocked" role="alert" class="bad mt-4 rounded-2xl px-4 py-3 font-medium">{{ blocked }}</p>
    </template>
  </UiModal>
</template>
