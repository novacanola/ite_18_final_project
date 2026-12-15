<script setup lang="ts">
// Calendar of scheduled maintenance. Click a marked day to see the equipment.
const store = useMiningStore()
const today = useToday()

const shown = ref(today.slice(0, 7)) // month on screen, e.g. "2026-10"
const selected = ref('')             // clicked day, '' = whole month

const first = computed(() => new Date(`${shown.value}-01T00:00:00Z`))
const title = computed(() => first.value.toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' }))
const blanks = computed(() => first.value.getUTCDay()) // empty boxes before day 1

const pending = computed(() => store.schedules.filter(s => s.status !== 'Completed'))
const inMonth = computed(() => pending.value.filter(s => s.schedule_date.startsWith(shown.value)))

const days = computed(() => {
  const total = new Date(Date.UTC(first.value.getUTCFullYear(), first.value.getUTCMonth() + 1, 0)).getUTCDate()
  return Array.from({ length: total }, (_, i) => {
    const date = `${shown.value}-${String(i + 1).padStart(2, '0')}`
    const items = inMonth.value.filter(s => s.schedule_date === date)
    return { number: i + 1, date, count: items.length, overdue: items.some(s => s.status === 'Overdue') }
  })
})

const list = computed(() => (selected.value ? inMonth.value.filter(s => s.schedule_date === selected.value) : inMonth.value))

function changeMonth(step: number) {
  const date = new Date(first.value)
  date.setUTCMonth(date.getUTCMonth() + step)
  shown.value = date.toISOString().slice(0, 7)
  selected.value = ''
}
</script>

<template>
  <section class="card">
    <div class="flex items-center justify-between">
      <button type="button" class="size-11 rounded-full hover:bg-sand" aria-label="Previous month" @click="changeMonth(-1)">‹</button>
      <h2 aria-live="polite">{{ title }}</h2>
      <button type="button" class="size-11 rounded-full hover:bg-sand" aria-label="Next month" @click="changeMonth(1)">›</button>
    </div>

    <div class="mt-2 grid grid-cols-7 gap-1 text-center text-sm">
      <span v-for="d in ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']" :key="d" class="text-muted">{{ d }}</span>
      <span v-for="n in blanks" :key="'blank' + n" />
      <button
        v-for="day in days" :key="day.date" type="button" :disabled="!day.count"
        class="h-9 rounded-full disabled:cursor-default"
        :class="[
          day.count ? (day.overdue ? 'bad font-semibold' : 'info font-semibold') : '',
          day.date === today ? 'border-2 border-brand' : '',
          selected === day.date ? 'outline-2 outline-ink' : ''
        ]"
        :aria-label="day.count ? `${formatDate(day.date)}, ${day.count} scheduled${day.overdue ? ', overdue' : ''}` : formatDate(day.date)"
        :aria-pressed="day.count ? selected === day.date : undefined"
        @click="selected = selected === day.date ? '' : day.date"
      >{{ day.number }}</button>
    </div>

    <ul class="mt-3 space-y-2 border-t border-sand pt-3">
      <li v-for="s in list" :key="s.schedule_id">
        <NuxtLink :to="`/equipment/${store.machine(s.equipment_id)?.asset_code}`" class="flex items-center justify-between gap-3 rounded-2xl p-2 hover:bg-sand/50">
          <span>
            <b>{{ store.machine(s.equipment_id)?.equipment_name }}</b>
            <small class="block text-muted">{{ formatDate(s.schedule_date) }} · {{ s.description }}</small>
          </span>
          <UiStatusBadge :label="s.status" />
        </NuxtLink>
      </li>
      <li v-if="!list.length" class="text-muted">No maintenance scheduled this month.</li>
    </ul>
  </section>
</template>