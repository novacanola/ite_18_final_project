<script setup lang="ts">
defineProps<{ code: string; large?: boolean }>()
</script>

<template>
  <span
    class="grid shrink-0 place-items-center bg-latte font-semibold text-brand"
    :class="large ? 'size-20 rounded-3xl text-2xl' : 'size-11 rounded-2xl text-sm'"
  >{{ code.slice(0, 3) || '---' }}</span>
</template>