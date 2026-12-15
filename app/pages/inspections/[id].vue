<script setup lang="ts">
const route = useRoute()
const store = useMiningStore()
const { can } = useCurrentUser()
const { open } = useDialog()

// the number in the address, e.g. /inspections/3
const inspection = computed(() => store.db.inspection_records.find(i => i.inspection_id === Number(route.params.id)))
const machine = computed(() => inspection.value ? store.machine(inspection.value.equipment_id) : undefined)

const details = computed(() => !inspection.value ? [] : [
  ['Inspected by', store.userName(inspection.value.inspected_by)],
  ['Inspection date', formatDate(inspection.value.inspection_date)],
  ['Condition', inspection.value.condition_status],
  ['Result', inspection.value.result_status],
  ['Site', machine.value ? store.siteName(machine.value.site_id) : '—'],
  ['Recorded on', formatDate(inspection.value.created_at)]
])
</script>

<template>
  <div>
    <template v-if="inspection && machine">
      <UiPageHeader
        title="Inspection details" :subtitle="`${machine.asset_code} · ${machine.equipment_name}`"
        :crumbs="[{ label: 'Dashboard', to: '/' }, { label: 'Inspections', to: '/inspections' }, { label: `#${inspection.inspection_id}` }]"
      >
        <NuxtLink to="/inspections" class="btn">Back to list</NuxtLink>
        <NuxtLink :to="`/equipment/${machine.asset_code}`" class="btn">View equipment</NuxtLink>
        <button v-if="can('inspect')" class="btn btn-solid" @click="open('inspection', inspection.inspection_id)">Edit</button>
      </UiPageHeader>

      <section class="card mb-5">
        <dl class="grid gap-x-8 gap-y-4 sm:grid-cols-2 xl:grid-cols-3">
          <div v-for="[label, value] in details" :key="label">
            <dt class="text-sm text-muted">{{ label }}</dt>
            <dd class="font-semibold">{{ value }}</dd>
          </div>
        </dl>
      </section>

      <div class="grid items-start gap-5 md:grid-cols-2">
        <section class="card">
          <h2 class="mb-2">Findings</h2>
          <p>{{ inspection.findings || 'No findings recorded.' }}</p>
        </section>
        <section class="card">
          <h2 class="mb-2">Recommendations</h2>
          <p>{{ inspection.recommendations || 'No recommendations recorded.' }}</p>
        </section>
      </div>
    </template>

    <section v-else class="card mt-8 text-center">
      <h1>Not found</h1>
      <p class="my-3 text-lg text-muted">There is no inspection with the number {{ route.params.id }}.</p>
      <NuxtLink to="/inspections" class="btn btn-solid">Back to inspections</NuxtLink>
    </section>
  </div>
</template>
