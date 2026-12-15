<script setup lang="ts">
const props = defineProps<{ id: number }>()
const store = useMiningStore()
const machine = computed(() => store.machine(props.id))
</script>

<template>
  <div v-if="machine" class="flex items-center gap-3">
    <UiEquipmentTile :code="machine.asset_code" />
    <div>
      <NuxtLink :to="`/equipment/${machine.asset_code}`" class="font-semibold underline underline-offset-4">{{ machine.asset_code }}</NuxtLink>
      <small class="block text-muted">{{ machine.equipment_name }}</small>
    </div>
  </div>
</template>