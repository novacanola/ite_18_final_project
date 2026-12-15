<script setup lang="ts">
import { STATUSES } from '~~/shared/constants'

const store = useMiningStore()
const f = store.filters

// go back to page 1 when a filter changes
watch(() => [f.equipmentSearch, f.equipmentSite, f.equipmentStatus], () => { store.pages.equipment = 1 })

const columns = [
  { key: 'asset_code', label: 'Asset Code' },
  { key: 'equipment_name', label: 'Name' },
  { key: 'category', label: 'Category' },
  { key: 'site', label: 'Site' },
  { key: 'operational_status', label: 'Status' },
  { key: 'condition_status', label: 'Condition' },
  { key: 'action', label: 'Action' }
]
</script>

<template>
  <section class="card mt-5">
    <h2 class="text-2xl">Equipment</h2>
    <div class="mt-3 flex flex-wrap gap-3">
      <input v-model="f.equipmentSearch" type="search" placeholder="Search by ID, name, or type" aria-label="Search equipment" class="min-w-56 flex-1">
      <select v-model.number="f.equipmentSite" aria-label="Filter by site">
        <option :value="0">All Sites</option>
        <option v-for="s in store.db.mining_sites" :key="s.site_id" :value="s.site_id">{{ s.site_name }}</option>
      </select>
    </div>
    <div class="mt-3 flex flex-wrap gap-2" role="group" aria-label="Filter by status">
      <button
        v-for="s in ['All', ...STATUSES]" :key="s" type="button"
        class="min-h-11 rounded-full border-[1.5px] border-ink px-4 transition"
        :class="f.equipmentStatus === s ? 'bg-brand text-white' : 'hover:bg-sand'"
        :aria-pressed="f.equipmentStatus === s" @click="f.equipmentStatus = s"
      >{{ s }}</button>
    </div>

    <UiDataTable
      :columns="columns" :rows="store.filteredEquipment" row-key="equipment_id" caption="Equipment list"
      page-key="equipment" flash-table="equipment"
      empty="No equipment matches. Clear the filters or try another ID or type."
    >
      <template #asset_code="{ row }">
        <div class="flex items-center gap-3"><UiEquipmentTile :code="row.asset_code" /><b>{{ row.asset_code }}</b></div>
      </template>
      <template #category="{ row }">{{ store.categoryName(row.equipment_id) }}</template>
      <template #site="{ row }">{{ store.siteName(row.site_id) }}</template>
      <template #action="{ row }">
        <NuxtLink :to="`/equipment/${row.asset_code}`" :aria-label="`View details of ${row.asset_code}`" class="font-semibold underline underline-offset-4">View Details</NuxtLink>
      </template>
    </UiDataTable>
  </section>
</template>