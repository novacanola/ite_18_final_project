<script setup lang="ts">
defineProps<{ title: string; subtitle: string; crumbs: { label: string; to?: string }[] }>()
</script>

<template>
  <nav aria-label="Breadcrumb" class="flex justify-between gap-3 pb-2 pt-5 text-sm text-muted">
    <span>
      <template v-for="(crumb, i) in crumbs" :key="i">
        <template v-if="crumb.to"><NuxtLink :to="crumb.to" class="underline">{{ crumb.label }}</NuxtLink> / </template>
        <b v-else class="font-medium text-ink">{{ crumb.label }}</b>
      </template>
    </span>
  </nav>
  <div class="mb-6 flex flex-wrap items-end justify-between gap-3">
    <div>
      <h1>{{ title }}</h1>
      <p class="text-lg text-muted">{{ subtitle }}</p>
    </div>
    <div class="flex flex-wrap gap-2"><slot /></div>
  </div>
</template>