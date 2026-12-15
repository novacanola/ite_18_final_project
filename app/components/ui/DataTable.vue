<script setup lang="ts" generic="T extends object">
const props = withDefaults(defineProps<{
  columns: { key: string; label: string }[]
  rows: T[]
  rowKey: keyof T & string
  caption: string
  pageKey?: string
  perPage?: number
  empty?: string
  flashTable?: string
}>(), { perPage: 5, empty: 'Nothing to show yet.' })

const store = useMiningStore()
const { flash } = useDialog()

const pageCount = computed(() => Math.max(1, Math.ceil(props.rows.length / props.perPage)))
const page = computed({
  get: () => Math.min(props.pageKey ? store.pages[props.pageKey] ?? 1 : 1, pageCount.value),
  set: value => { if (props.pageKey) store.pages[props.pageKey] = value }
})
const visible = computed(() => props.pageKey
  ? props.rows.slice((page.value - 1) * props.perPage, page.value * props.perPage)
  : props.rows)
const first = computed(() => (props.rows.length ? (page.value - 1) * props.perPage + 1 : 0))
const idOf = (row: T) => Number(row[props.rowKey])
</script>

<template>
  <p v-if="!rows.length" class="py-6 text-muted">{{ empty }}</p>
  <div v-else class="overflow-x-auto">
    <table class="w-full min-w-[760px] text-left">
      <caption class="sr-only">{{ caption }}</caption>
      <thead>
        <tr class="border-b-[1.5px] border-latte">
          <th v-for="c in columns" :key="c.key" scope="col" class="whitespace-nowrap px-2 py-3 font-normal">{{ c.label }}</th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="row in visible" :key="idOf(row)"
          class="border-b border-sand hover:bg-sand/40"
          :class="{ 'row-flash': flash === `${flashTable}:${idOf(row)}` }"
        >
          <td v-for="c in columns" :key="c.key" class="px-2 py-3">
            <slot :name="c.key" :row="row">{{ (row as any)[c.key] }}</slot>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
  <div v-if="pageKey && rows.length" class="mt-3 flex flex-wrap items-center justify-between gap-3 text-sm text-muted">
    <span>Showing {{ first }} to {{ Math.min(page * perPage, rows.length) }} of {{ rows.length }}</span>
    <nav aria-label="Pages" class="flex gap-1">
      <button type="button" class="size-11 rounded-full border border-ink disabled:opacity-40" :disabled="page <= 1" aria-label="Previous page" @click="page = page - 1">‹</button>
      <button
        v-for="n in pageCount" :key="n" type="button" class="size-11 rounded-full border border-ink"
        :class="{ 'bg-brand text-white': n === page }" :aria-current="n === page ? 'page' : undefined" @click="page = n"
      >{{ n }}</button>
      <button type="button" class="size-11 rounded-full border border-ink disabled:opacity-40" :disabled="page >= pageCount" aria-label="Next page" @click="page = page + 1">›</button>
    </nav>
  </div>
</template>