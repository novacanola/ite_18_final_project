<script setup lang="ts">
const store = useMiningStore()
const { can } = useCurrentUser()
const { open, flash } = useDialog()

// the cards at the top
const kpis = computed(() => [
  { label: 'Active sites', value: store.db.mining_sites.filter(s => s.site_status === 'Active').length, icon: 'pin', tone: 'ok' },
  { label: 'Inactive sites', value: store.db.mining_sites.filter(s => s.site_status === 'Inactive').length, icon: 'pin', tone: 'gray' },
  { label: 'Categories', value: store.db.equipment_categories.length, icon: 'box', tone: 'info' },
  { label: 'Equipment', value: store.db.equipment.length, icon: 'tool', tone: 'gray' }
])

// one card per site, with its machines
const sites = computed(() => store.db.mining_sites.map(s => ({ ...s, machines: store.db.equipment.filter(e => e.site_id === s.site_id) })))

const categoryColumns = [
  { key: 'category_name', label: 'Category' }, { key: 'description', label: 'Description' },
  { key: 'total', label: 'Equipment' }, { key: 'actions', label: 'Action' }
]
const categories = computed(() => store.db.equipment_categories.map(c => ({
  ...c, total: store.db.equipment.filter(e => store.categoryOf(e.equipment_id)?.category_id === c.category_id).length
})))

// show this site's equipment on the dashboard table
async function viewEquipment(siteId: number) {
  store.filters.equipmentSite = siteId
  store.pages.equipment = 1
  await navigateTo('/')
}
</script>

<template>
  <div>
    <UiPageHeader title="Sites & Categories" subtitle="Where equipment operates and how it is classified" :crumbs="[{ label: 'Dashboard', to: '/' }, { label: 'Sites' }]">
      <button v-if="can('manageSites')" class="btn btn-solid" @click="open('site')">+ Add Site</button>
    </UiPageHeader>

    <section class="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Summary">
      <UiKpiCard v-for="k in kpis" :key="k.label" v-bind="k" />
    </section>

    <h2 class="mb-3 text-2xl">Mining sites</h2>
    <p v-if="!sites.length" class="card mb-6 text-muted">No sites yet.</p>
    <section v-else class="mb-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3" aria-label="Mining sites">
      <article v-for="s in sites" :key="s.site_id" class="card flex flex-col" :class="{ 'card-flash': flash === `mining_sites:${s.site_id}` }">
        <div class="flex items-start justify-between gap-3">
          <h3 class="text-xl font-semibold">{{ s.site_name }}</h3>
          <UiStatusBadge :label="s.site_status" />
        </div>
        <p class="mt-1 text-muted">{{ s.location_description || 'No location added' }}</p>
        <p class="mt-4 text-4xl">{{ s.machines.length }}<span class="ml-2 text-base text-muted">{{ s.machines.length === 1 ? 'machine' : 'machines' }}</span></p>
        <p v-if="!s.machines.length" class="mt-2 text-muted">No machines assigned</p>
        <ul v-else class="mt-3 flex flex-wrap gap-2">
          <li v-for="e in s.machines" :key="e.equipment_id">
            <NuxtLink :to="`/equipment/${e.asset_code}`" class="inline-flex min-h-9 items-center gap-2 rounded-full border border-sand px-3 text-sm hover:bg-sand">
              {{ e.asset_code }} <UiStatusBadge :label="e.operational_status" />
            </NuxtLink>
          </li>
        </ul>
        <div class="mt-auto flex flex-wrap items-center gap-3 pt-4">
          <button type="button" :aria-label="`View equipment at ${s.site_name}`" class="underline underline-offset-4" @click="viewEquipment(s.site_id)">View equipment</button>
          <button v-if="can('manageSites')" type="button" :aria-label="`Edit ${s.site_name}`" class="ml-auto grid size-11 place-items-center rounded-full hover:bg-sand" @click="open('site', s.site_id)"><UiAppIcon name="edit" /></button>
        </div>
      </article>
    </section>

    <section class="card">
      <div class="mb-2 flex flex-wrap items-center justify-between gap-3">
        <h2 class="text-2xl">Equipment categories</h2>
        <button v-if="can('manageSites')" class="btn" @click="open('category')">+ Add Category</button>
      </div>
      <UiDataTable
        :columns="categoryColumns" :rows="categories" row-key="category_id" caption="Equipment categories"
        page-key="categories" flash-table="equipment_categories" empty="No categories yet."
      >
        <template #category_name="{ row }"><b>{{ row.category_name }}</b></template>
        <template #description="{ row }">{{ row.description || '—' }}</template>
        <template #actions="{ row }">
          <button v-if="can('manageSites')" type="button" :aria-label="`Edit ${row.category_name}`" class="grid size-11 place-items-center rounded-full hover:bg-sand" @click="open('category', row.category_id)"><UiAppIcon name="edit" /></button>
        </template>
      </UiDataTable>
    </section>
  </div>
</template>
