<script setup lang="ts">
const props = defineProps<{ value: number }>()
const shown = ref(props.value)

function run(to: number) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { shown.value = to; return }
  const start = performance.now()
  const step = (now: number) => {
    const p = Math.min((now - start) / 800, 1)
    shown.value = Math.round(to * (1 - Math.pow(1 - p, 3)))
    if (p < 1) requestAnimationFrame(step)
  }
  requestAnimationFrame(step)
}

onMounted(() => run(props.value))
watch(() => props.value, run)
</script>

<template>
  <span>{{ shown }}</span>
</template>