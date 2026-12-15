<script setup lang="ts">
import { CONDITIONS, RESULTS } from '~~/shared/constants'

const store = useMiningStore()
const { dialog } = useDialog()
const { user } = useCurrentUser()
const today = useToday()

// when the pop-up was opened with an id, we are editing that inspection
const editing = store.db.inspection_records.find(i => i.inspection_id === dialog.value?.id)

const v = reactive({
  equipment_id: String(editing?.equipment_id ?? dialog.value?.equipmentId ?? ''),
  inspected_by: String(editing?.inspected_by ?? user.value?.user_id ?? ''),
  inspection_date: editing?.inspection_date ?? today,
  condition_status: editing?.condition_status ?? '',
  findings: editing?.findings ?? '',
  recommendations: editing?.recommendations ?? '',
  result_status: editing?.result_status ?? ''
})
const { errors, busy, formError, check, send, goToRow, close } = useFormDialog(v)

const inspectors = store.db.users.filter(u => u.is_active || u.user_id === editing?.inspected_by)

async function submit() {
  const found: Record<string, string> = {}
  if (!v.equipment_id) found.equipment_id = 'Choose the equipment you inspected.'
  if (!v.inspected_by) found.inspected_by = 'Choose who did the inspection.'
  if (!v.inspection_date || v.inspection_date > today) found.inspection_date = 'Pick a date that is today or earlier.'
  if (!v.condition_status) found.condition_status = 'Select the machine\'s condition.'
  if (!v.findings.trim()) found.findings = 'Describe what you found, even if it is "No issues found."'
  if (!v.result_status) found.result_status = 'Select the inspection result.'
  if (!check(found)) return

  const code = store.machine(Number(v.equipment_id))?.asset_code
  const row = await send('inspection_records', {
    equipment_id: Number(v.equipment_id), inspected_by: Number(v.inspected_by), inspection_date: v.inspection_date,
    condition_status: v.condition_status, findings: v.findings.trim(), recommendations: v.recommendations.trim(),
    result_status: v.result_status
  }, editing?.inspection_id, editing ? `Inspection updated for ${code}` : `Inspection recorded for ${code}`)
  if (!row) return

  // make sure the saved row can be seen in the table
  const f = store.filters
  if (!store.filteredInspections.some(i => i.inspection_id === row.inspection_id)) {
    f.inspectionSearch = ''; f.inspectionResult = 'All'; f.inspectionFrom = ''; f.inspectionTo = ''
  }
  goToRow('inspections', store.filteredInspections, i => i.inspection_id === row.inspection_id)
}
</script>

<template>
  <UiModal
    :title="editing ? 'Edit Inspection' : 'Add Inspection'"
    :subtitle="editing ? 'Update this inspection record' : 'Record a new equipment inspection'"
    :submit-label="editing ? 'Save Changes' : 'Submit Inspection'"
    form-title="Inspection details" aside-title="Equipment information (auto-filled)"
    :busy="busy" :error="formError" @submit="submit" @close="close"
  >
    <UiField v-slot="a" name="equipment_id" label="Equipment ID" required :error="errors.equipment_id">
      <select v-bind="a" v-model="v.equipment_id">
        <option value="">Select equipment</option>
        <option v-for="e in store.db.equipment" :key="e.equipment_id" :value="String(e.equipment_id)">{{ e.asset_code }} · {{ e.equipment_name }}</option>
      </select>
    </UiField>

    <UiField v-slot="a" name="inspected_by" label="Inspected by" required :error="errors.inspected_by">
      <select v-bind="a" v-model="v.inspected_by">
        <option value="">Select inspector</option>
        <option v-for="u in inspectors" :key="u.user_id" :value="String(u.user_id)">{{ u.full_name }}</option>
      </select>
    </UiField>

    <UiField v-slot="a" name="inspection_date" label="Inspection date" required :error="errors.inspection_date">
      <input v-bind="a" v-model="v.inspection_date" type="date" :max="today">
    </UiField>

    <UiField name="condition_status" label="Condition status" required group :error="errors.condition_status">
      <UiChoiceGroup v-model="v.condition_status" :options="CONDITIONS" />
    </UiField>

    <UiField v-slot="a" name="findings" label="Findings" required :error="errors.findings" :count="`${v.findings.length}/500`">
      <textarea v-bind="a" v-model="v.findings" maxlength="500" placeholder="What did you find?" />
    </UiField>

    <UiField v-slot="a" name="recommendations" label="Recommendations" :count="`${v.recommendations.length}/500`">
      <textarea v-bind="a" v-model="v.recommendations" maxlength="500" placeholder="Optional" />
    </UiField>

    <UiField name="result_status" label="Result status" required group :error="errors.result_status">
      <UiChoiceGroup v-model="v.result_status" :options="RESULTS" />
    </UiField>

    <template #aside><FormsEquipmentInfo :equipment-id="Number(v.equipment_id) || null" kind="inspection" /></template>
  </UiModal>
</template>
