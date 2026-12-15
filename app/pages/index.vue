<script setup lang="ts">
const store = useMiningStore()
const { can } = useCurrentUser()
const { open } = useDialog()
const columns = [
  { key: 'asset_code', label: 'Asset Code' },
  { key: 'equipment_name', label: 'Name' },
  { key: 'operational_status', label: 'Status' }
]
</script>

<template>
  <div>
    <UiPageHeader title="Equipment Overview" subtitle="All Mining Sites" :crumbs="[{ label: 'Dashboard' }]">
      <button v-if="can('addEquipment')" class="btn btn-solid" @click="open('equipment')">+ Add Equipment</button>
    </UiPageHeader>
    <div class="grid items-start gap-5 xl:grid-cols-[3fr_2fr]">
      <DashboardActivityChart />
      <DashboardScheduleCalendar />
    </div>
    <DashboardEquipmentTable />
  </div>
</template>
