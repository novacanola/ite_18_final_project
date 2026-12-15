<script setup lang="ts">
import { SITE_STATUSES } from '~~/shared/constants'

const store = useMiningStore()
const { dialog } = useDialog()

// opened with an id = editing that site
const editing = store.db.mining_sites.find(s => s.site_id === dialog.value?.id)

const v = reactive({
  site_name: editing?.site_name ?? '',
  location_description: editing?.location_description ?? '',
  site_status: editing?.site_status ?? 'Active'
})
const { errors, busy, formError, check, send, goToRow, close } = useFormDialog(v)

const machineCount = editing ? store.db.equipment.filter(e => e.site_id === editing.site_id).length : 0

async function submit() {
  const found: Record<string, string> = {}
  const name = v.site_name.trim()
  if (!name) found.site_name = 'Enter the site name.'
  else if (store.db.mining_sites.some(s => s.site_id !== editing?.site_id && s.site_name.toLowerCase() === name.toLowerCase())) found.site_name = 'A site with that name already exists.'
  if (!check(found)) return

  const row = await send('mining_sites', { site_name: name, location_description: v.location_description.trim(), site_status: v.site_status },
    editing?.site_id, editing ? `Site updated: ${name}` : `Site added: ${name}`)
  if (row) goToRow('sites', store.db.mining_sites, s => s.site_id === row.site_id, 6)
}
</script>

<template>
  <UiModal
    :title="editing ? 'Edit Site' : 'Add Site'" :subtitle="editing ? `Update ${editing.site_name}` : 'Add a place where equipment operates'"
    :submit-label="editing ? 'Save Changes' : 'Add Site'" form-title="Site details" aside-title="Preview"
    :busy="busy" :error="formError" @submit="submit" @close="close"
  >
    <UiField v-slot="a" name="site_name" label="Site name" required :error="errors.site_name">
      <input v-bind="a" v-model="v.site_name" type="text" maxlength="150" placeholder="e.g. Butuan City">
    </UiField>
    <UiField v-slot="a" name="location_description" label="Location" :count="`${v.location_description.length}/500`">
      <textarea v-bind="a" v-model="v.location_description" maxlength="500" placeholder="Province, address, or landmarks (optional)" />
    </UiField>
    <UiField name="site_status" label="Status" required group>
      <UiChoiceGroup v-model="v.site_status" :options="SITE_STATUSES" />
    </UiField>

    <template #aside>
      <div class="flex items-start justify-between gap-3">
        <p class="text-2xl font-semibold" :class="{ 'text-muted': !v.site_name.trim() }">{{ v.site_name.trim() || 'Site name' }}</p>
        <UiStatusBadge :label="v.site_status" />
      </div>
      <p class="mt-1" :class="{ 'text-muted': !v.location_description.trim() }">{{ v.location_description.trim() || 'No location yet' }}</p>
      <p v-if="editing" class="mt-4 text-muted">{{ machineCount }} {{ machineCount === 1 ? 'machine is' : 'machines are' }} at this site.</p>
      <p v-if="editing && v.site_status === 'Inactive' && machineCount" class="mt-3 font-medium">Machines already here stay here, but no new equipment can be added to an inactive site.</p>
    </template>
  </UiModal>
</template>
