// summary card nga naay icon ug dako nga number.


<script setup lang="ts">
defineProps<{ label: string; value: number; icon: string; tone: string }>()
</script>

<template>
  <div class="card flex items-center gap-4">
    <span class="grid size-14 shrink-0 place-items-center rounded-full" :class="tone"><UiAppIcon :name="icon" /></span>
    <div>
      <span class="block text-sm text-muted">{{ label }}</span>
      <UiCountUp class="text-4xl font-normal" :value="value" />
    </div>
  </div>
</template>