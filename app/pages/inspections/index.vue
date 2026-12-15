<script setup lang="ts">
import { RESULTS } from '~~/shared/constants'

const store = useMiningStore()
const { can } = useCurrentUser()
const { open } = useDialog()
const f = store.filters

// go back to page 1 when a filter changes
watch(() => [f.inspectionSearch, f.inspectionResult, f.inspectionFrom, f.inspectionTo], () => { store.pages.inspections = 1 })

const columns = [
  { key: 'equipment', label: 'Equipment' }, { key: 'by', label: 'Inspected By' }, { key: 'date', label: 'Inspection Date' },
  { key: 'condition_status', label: 'Condition' }, { key: 'findings', label: 'Findings' },
  { key: 'recommendations', label: 'Recommendations' }, { key: 'result_status', label: 'Result' }, { key: 'actions', label: 'Actions' }
]
const codeOf = (equipmentId: number) => store.machine(equipmentId)?.asset_code
</script>

<template>
  <div>
    <UiPageHeader title="Inspections" subtitle="Monitor and record equipment inspections for safety and reliability." :crumbs="[{ label: 'Dashboard', to: '/' }, { label: 'Inspections' }]">
      <button v-if="can('inspect')" class="btn btn-solid" @click="open('inspection')">+ Add Inspection</button>
    </UiPageHeader>

    <section class="card">
      <div class="mb-2 flex flex-wrap gap-3">
        <input v-model="f.inspectionSearch" type="search" placeholder="Search by equipment ID, inspector, or findings" aria-label="Search inspections" class="min-w-56 flex-1">
        <select v-model="f.inspectionResult" aria-label="Filter by result">
          <option value="All">All Results</option>
          <option v-for="r in RESULTS" :key="r">{{ r }}</option>
        </select>
        <UiDateRangeFilter v-model:from="f.inspectionFrom" v-model:to="f.inspectionTo" />
      </div>

      <UiDataTable
        :columns="columns" :rows="store.filteredInspections" row-key="inspection_id" caption="Inspection records"
        page-key="inspections" flash-table="inspection_records"
        empty="No inspections match. Clear the search, dates, or choose All Results."
      >
        <template #equipment="{ row }"><UiEquipmentLink :id="row.equipment_id" /></template>
        <template #by="{ row }">{{ store.userName(row.inspected_by) }}</template>
        <template #date="{ row }">{{ formatDate(row.inspection_date) }}</template>
        <template #condition_status="{ row }"><UiStatusBadge :label="row.condition_status" /></template>
        <template #result_status="{ row }"><UiStatusBadge :label="row.result_status" /></template>
        <template #actions="{ row }">
          <div class="flex gap-1">
            <NuxtLink :to="`/inspections/${row.inspection_id}`" :aria-label="`View inspection of ${codeOf(row.equipment_id)}`" class="grid size-11 place-items-center rounded-full hover:bg-sand"><UiAppIcon name="view" /></NuxtLink>
            <button v-if="can('inspect')" type="button" :aria-label="`Edit inspection of ${codeOf(row.equipment_id)}`" class="grid size-11 place-items-center rounded-full hover:bg-sand" @click="open('inspection', row.inspection_id)"><UiAppIcon name="edit" /></button>
          </div>
        </template>
      </UiDataTable>
    </section>
  </div>
</template>
