<script setup lang="ts">
// Line graph: maintenance jobs and inspections in the last 6 months
const store = useMiningStore()
const today = useToday()

const months = computed(() => {
  const year = Number(today.slice(0, 4))
  const month = Number(today.slice(5, 7)) - 1
  return Array.from({ length: 6 }, (_, i) => {
    const date = new Date(Date.UTC(year, month - 5 + i, 1))
    const key = date.toISOString().slice(0, 7) // e.g. "2026-10"
    return {
      key,
      label: date.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' }),
      maintenance: store.db.maintenance_records.filter(r => r.maintenance_date.startsWith(key)).length,
      inspections: store.db.inspection_records.filter(r => r.inspection_date.startsWith(key)).length
    }
  })
})

// highest value on the graph, rounded up to an even number
const max = computed(() => Math.ceil(Math.max(2, ...months.value.flatMap(m => [m.maintenance, m.inspections])) / 2) * 2)

// turn a month number and a count into a position inside the SVG
const x = (i: number) => 40 + i * 104
const y = (value: number) => 200 - (value / max.value) * 180
const points = (key: 'maintenance' | 'inspections') => months.value.map((m, i) => `${x(i)},${y(m[key])}`).join(' ')

const series = [
  { key: 'maintenance', label: 'Maintenance', color: '#543827', dash: undefined },
  { key: 'inspections', label: 'Inspections', color: '#7E8347', dash: '7 5' }
] as const
</script>

<template>
  <section class="card">
    <h2>Monthly activity</h2>
    <div class="mt-2 flex gap-5 text-sm text-muted">
      <span v-for="s in series" :key="s.key" class="flex items-center gap-2">
        <svg width="28" height="8" aria-hidden="true"><line x1="0" y1="4" x2="28" y2="4" :stroke="s.color" stroke-width="3" :stroke-dasharray="s.dash" /></svg>
        {{ s.label }}
      </span>
    </div>

    <svg viewBox="0 0 580 230" class="mt-3 w-full" role="img" aria-label="Line graph of maintenance and inspections per month">
      <g v-for="step in [0, max / 2, max]" :key="step">
        <line x1="30" x2="570" :y1="y(step)" :y2="y(step)" class="stroke-sand" />
        <text x="20" :y="y(step) + 4" text-anchor="end" class="fill-muted text-xs">{{ step }}</text>
      </g>
      <g v-for="s in series" :key="s.key">
        <polyline :points="points(s.key)" fill="none" :stroke="s.color" stroke-width="3" :stroke-dasharray="s.dash" stroke-linejoin="round" />
        <circle v-for="(m, i) in months" :key="m.key" :cx="x(i)" :cy="y(m[s.key])" r="5" :fill="s.color">
          <title>{{ m.label }}: {{ m[s.key] }} {{ s.label }}</title>
        </circle>
      </g>
      <text v-for="(m, i) in months" :key="m.key" :x="x(i)" y="224" text-anchor="middle" class="fill-muted text-xs">{{ m.label }}</text>
    </svg>

    <table class="sr-only">
      <caption>Monthly activity</caption>
      <thead><tr><th>Month</th><th>Maintenance</th><th>Inspections</th></tr></thead>
      <tbody>
        <tr v-for="m in months" :key="m.key"><td>{{ m.label }}</td><td>{{ m.maintenance }}</td><td>{{ m.inspections }}</td></tr>
      </tbody>
    </table>
  </section>
</template>