<script setup lang="ts">
import { STATUSES, CONDITIONS } from '~~/shared/constants'

const store = useMiningStore()
const { dialog } = useDialog()
const today = useToday()

// when the pop-up was opened with an id, we are editing that machine
const editing = store.db.equipment.find(e => e.equipment_id === dialog.value?.id)
const model = editing ? store.modelOf(editing.equipment_id) : undefined

const v = reactive({
  asset_code: editing?.asset_code ?? '',
  equipment_name: editing?.equipment_name ?? '',
  category_id: String(model?.category_id ?? ''),
  site_id: String(editing?.site_id ?? ''),
  manufacturer: model?.manufacturer ?? '',
  model_name: model && model.model_name !== 'Generic' ? model.model_name : '',
  serial_number: editing?.serial_number ?? '',
  purchase_date: editing?.purchase_date ?? '',
  operational_status: editing?.operational_status ?? 'Available',
  condition_status: editing?.condition_status ?? 'Good'
})
const { errors, busy, formError, check, send, goToRow, close } = useFormDialog(v)

// only active sites can be chosen (an old machine may keep its current site)
const sites = store.db.mining_sites.filter(s => s.site_status === 'Active' || s.site_id === editing?.site_id)
const others = store.db.equipment.filter(e => e.equipment_id !== editing?.equipment_id)

async function submit() {
  const found: Record<string, string> = {}
  const code = v.asset_code.trim()
  const serial = v.serial_number.trim()
  if (!code) found.asset_code = 'Enter an asset code.'
  else if (others.some(e => e.asset_code.toLowerCase() === code.toLowerCase())) found.asset_code = 'That asset code is already used.'
  if (!v.equipment_name.trim()) found.equipment_name = 'Enter the equipment name.'
  if (!v.category_id) found.category_id = 'Choose a category.'
  if (!v.site_id) found.site_id = 'Choose an active mining site.'
  if (serial && others.some(e => e.serial_number.toLowerCase() === serial.toLowerCase())) found.serial_number = 'That serial number is already registered.'
  if (v.purchase_date > today) found.purchase_date = 'The purchase date cannot be in the future.'
  if (!check(found)) return

  const row = await send('equipment', {
    asset_code: code, equipment_name: v.equipment_name.trim(), category_id: Number(v.category_id), site_id: Number(v.site_id),
    manufacturer: v.manufacturer.trim(), model_name: v.model_name.trim(), serial_number: serial,
    purchase_date: v.purchase_date, operational_status: v.operational_status, condition_status: v.condition_status
  }, editing?.equipment_id, editing ? `Equipment updated: ${code}` : `Equipment added: ${code}`)
  if (!row) return

  const f = store.filters
  if (!store.filteredEquipment.some(e => e.equipment_id === row.equipment_id)) {
    f.equipmentSearch = ''; f.equipmentSite = 0; f.equipmentStatus = 'All'
  }
  goToRow('equipment', store.filteredEquipment, e => e.equipment_id === row.equipment_id)
}

const categoryName = computed(() => store.db.equipment_categories.find(c => c.category_id === Number(v.category_id))?.category_name)
const siteName = computed(() => store.db.mining_sites.find(s => s.site_id === Number(v.site_id))?.site_name)
const preview = computed<[string, string][]>(() => [
  ['Category', categoryName.value || '—'], ['Site', siteName.value || '—'], ['Manufacturer', v.manufacturer || '—'],
  ['Model', v.model_name || '—'], ['Serial number', v.serial_number || '—'], ['Purchased', v.purchase_date ? formatDate(v.purchase_date) : '—']
])
</script>

<template>
  <UiModal
    :title="editing ? 'Edit Equipment' : 'Add Equipment'"
    :subtitle="editing ? `Update ${editing.asset_code}` : 'Register a new machine in the fleet'"
    :submit-label="editing ? 'Save Changes' : 'Add Equipment'"
    form-title="Equipment details" aside-title="Preview"
    :busy="busy" :error="formError" @submit="submit" @close="close"
  >
    <UiField v-slot="a" name="asset_code" label="Asset code" required :error="errors.asset_code">
      <input v-bind="a" v-model="v.asset_code" type="text" maxlength="50" placeholder="e.g. EXC-002">
    </UiField>
    <UiField v-slot="a" name="equipment_name" label="Equipment name" required :error="errors.equipment_name">
      <input v-bind="a" v-model="v.equipment_name" type="text" maxlength="150" placeholder="e.g. Excavator 02">
    </UiField>

    <div class="grid gap-x-4 sm:grid-cols-2">
      <UiField v-slot="a" name="category_id" label="Category" required :error="errors.category_id">
        <select v-bind="a" v-model="v.category_id">
          <option value="">Select</option>
          <option v-for="c in store.db.equipment_categories" :key="c.category_id" :value="String(c.category_id)">{{ c.category_name }}</option>
        </select>
      </UiField>
      <UiField v-slot="a" name="site_id" label="Mining site" required :error="errors.site_id">
        <select v-bind="a" v-model="v.site_id">
          <option value="">Select</option>
          <option v-for="s in sites" :key="s.site_id" :value="String(s.site_id)">{{ s.site_name }}</option>
        </select>
      </UiField>
      <UiField v-slot="a" name="manufacturer" label="Manufacturer">
        <input v-bind="a" v-model="v.manufacturer" type="text" maxlength="80" placeholder="Optional">
      </UiField>
      <UiField v-slot="a" name="model_name" label="Model">
        <input v-bind="a" v-model="v.model_name" type="text" maxlength="100" placeholder="Optional">
      </UiField>
      <UiField v-slot="a" name="serial_number" label="Serial number" :error="errors.serial_number">
        <input v-bind="a" v-model="v.serial_number" type="text" maxlength="100" placeholder="Optional">
      </UiField>
      <UiField v-slot="a" name="purchase_date" label="Purchase date" :error="errors.purchase_date">
        <input v-bind="a" v-model="v.purchase_date" type="date" :max="today">
      </UiField>
    </div>

    <UiField name="operational_status" label="Operational status" required group>
      <UiChoiceGroup v-model="v.operational_status" :options="STATUSES" />
    </UiField>
    <UiField name="condition_status" label="Condition" required group>
      <UiChoiceGroup v-model="v.condition_status" :options="CONDITIONS" />
    </UiField>

    <template #aside>
      <div class="flex items-center gap-4">
        <UiEquipmentTile :code="v.asset_code.trim()" large />
        <div>
          <p class="text-2xl font-semibold" :class="{ 'text-muted': !v.asset_code.trim() }">{{ v.asset_code.trim() || 'Asset code' }}</p>
          <p :class="{ 'text-muted': !v.equipment_name.trim() }">{{ v.equipment_name.trim() || 'Equipment name' }}</p>
          <p class="mt-2 flex flex-wrap gap-2"><UiStatusBadge :label="v.operational_status" /><UiStatusBadge :label="v.condition_status" /></p>
        </div>
      </div>
      <dl class="mt-4 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2">
        <template v-for="[label, value] in preview" :key="label">
          <dt class="text-muted">{{ label }}</dt>
          <dd class="font-semibold">{{ value }}</dd>
        </template>
      </dl>
    </template>
  </UiModal>
</template>
