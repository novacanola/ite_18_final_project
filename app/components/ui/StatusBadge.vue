<script setup lang="ts">
defineProps<{ label: string }>()
</script>

<template>
  <span class="badge" :class="toneOf(label)">{{ label }}</span>
</template>
