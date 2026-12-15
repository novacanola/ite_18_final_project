<script setup lang="ts">
definePageMeta({ middleware: 'permission', permission: 'viewActivity' })
const store = useMiningStore()
const { can } = useCurrentUser()
const f = store.filters

const columns = [
  { key: 'when', label: 'When' }, { key: 'who', label: 'User' }, { key: 'action', label: 'Action' },
  { key: 'entity_type', label: 'Type' }, { key: 'details', label: 'Details' }
]

// the choices in the filter come from the data itself
const types = computed(() => [...new Set(store.db.activity_logs.map(l => l.entity_type))])

watch(() => [f.activityType, f.activityFrom, f.activityTo], () => { store.pages.activity = 1 })
</script>

<template>
  <div>
    <UiPageHeader title="Activity" subtitle="Who did what in the system" :crumbs="[{ label: 'Dashboard', to: '/' }, { label: 'Activity' }]" />

    <section v-if="can('viewActivity')" class="card">
      <div class="mb-2 flex flex-wrap items-center gap-3">
        <select v-model="f.activityType" aria-label="Filter by type">
          <option value="All">All Types</option>
          <option v-for="t in types" :key="t">{{ t }}</option>
        </select>
        <UiDateRangeFilter v-model:from="f.activityFrom" v-model:to="f.activityTo" />
      </div>

      <UiDataTable :columns="columns" :rows="store.filteredLogs" row-key="log_id" caption="Activity log" page-key="activity" empty="No activity matches. Clear the type or dates.">
        <template #when="{ row }">{{ formatDate(row.created_at) }}</template>
        <template #who="{ row }">{{ store.userName(row.user_id) }}</template>
      </UiDataTable>
    </section>

    <section v-else class="card">
      <p class="text-lg text-muted">Only an Admin can see the activity log.</p>
    </section>
  </div>
</template>
