<script setup lang="ts">
// Pill buttons where exactly one can be chosen (like radio buttons). Use inside <UiField group>.
const model = defineModel<string>({ default: '' })
defineProps<{ options: readonly string[] }>()
</script>

<template>
  <div class="flex flex-wrap gap-2">
    <button
      v-for="o in options" :key="o" type="button" role="radio" :aria-checked="model === o"
      class="min-h-11 rounded-full border-[1.5px] px-4 transition"
      :class="model === o ? 'border-brand bg-brand text-white' : 'border-ink bg-paper hover:bg-sand'"
      @click="model = o"
    >{{ o }}</button>
  </div>
</template>
