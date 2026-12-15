<script setup lang="ts">
// The "Equipment information (auto-filled)" panel next to the forms
const props = defineProps<{ equipmentId: number | null; kind: 'inspection' | 'maintenance' | 'assign' }>()
const store = useMiningStore()

const machine = computed(() => (props.equipmentId ? store.machine(props.equipmentId) : undefined))

const rows = computed<[string, string][]>(() => {
  const m = machine.value
  if (!m) return []
  const assignment = store.currentAssignment(m.equipment_id)
  const base: [string, string][] = [
    ['Category', store.categoryName(m.equipment_id)],
    ['Site', store.siteName(m.site_id)],
    ['Assigned to', assignment ? store.userName(assignment.assigned_to_user_id) : 'Not assigned']
  ]
  if (props.kind === 'inspection') {
    const last = store.inspectionsFor(m.equipment_id)[0]
    base.push(['Last inspection', last ? `${formatDate(last.inspection_date)} · ${last.condition_status}` : 'None yet'])
  }
  if (props.kind === 'maintenance') {
    const done = store.records.find(r => r.equipment_id === m.equipment_id && r.status === 'Completed')
    const next = store.schedules.find(s => s.equipment_id === m.equipment_id && s.status !== 'Completed')
    base.push(
      ['Last completed', done ? formatDate(done.maintenance_date) : 'None yet'],
      ['Next scheduled', next ? `${formatDate(next.schedule_date)} · ${store.typeName(next.maintenance_type_id)}` : 'Nothing scheduled']
    )
  }
  return base
})
</script>

<template>
  <p v-if="!machine" class="text-muted">Choose equipment to see its details here.</p>
  <template v-else>
    <div class="flex items-center gap-4">
      <UiEquipmentTile :code="machine.asset_code" large />
      <div>
        <p class="text-2xl font-semibold">{{ machine.asset_code }}</p>
        <p>{{ machine.equipment_name }}</p>
        <p class="mt-2"><UiStatusBadge :label="machine.operational_status" /></p>
      </div>
    </div>
    <dl class="mt-4 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2">
      <template v-for="[label, value] in rows" :key="label">
        <dt class="text-muted">{{ label }}</dt>
        <dd class="font-semibold">{{ value }}</dd>
      </template>
    </dl>
  </template>
</template>
