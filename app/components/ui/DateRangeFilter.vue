<script setup lang="ts">
// Two date boxes (From / To). Leave one empty for "no limit". Use: <UiDateRangeFilter v-model:from="f.a" v-model:to="f.b" />
const from = defineModel<string>('from', { default: '' })
const to = defineModel<string>('to', { default: '' })
</script>

<template>
  <div class="flex flex-wrap items-center gap-x-4 gap-y-2" role="group" aria-label="Filter by date range">
    <label class="flex items-center gap-2 text-muted">
      <span>From</span>
      <input v-model="from" type="date" :max="to || undefined" class="text-ink">
    </label>
    <label class="flex items-center gap-2 text-muted">
      <span>To</span>
      <input v-model="to" type="date" :min="from || undefined" class="text-ink">
    </label>
    <button v-if="from || to" type="button" class="btn" @click="from = ''; to = ''">Clear dates</button>
  </div>
</template>
