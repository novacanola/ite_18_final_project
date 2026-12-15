import type { TableName } from '~/types'
import { PRIMARY_KEYS } from '~~/shared/constants'

// Everything the pop-up forms have in common: errors, saving, and showing the saved row.
// Pass the form's reactive values, in the same order as the fields on screen.
export function useFormDialog(values: Record<string, unknown>) {
  const store = useMiningStore()
  const { close, saved } = useDialog()
  const busy = ref(false)
  const formError = ref('')
  const errors = reactive<Record<string, string>>({})

  // an error goes away as soon as that field is changed
  watch(() => ({ ...values }), (now, before) => {
    for (const k in now) if (now[k] !== before[k]) delete errors[k]
  })

  // true when everything is fine; otherwise shows the errors and moves focus to the first bad field
  function check(found: Record<string, string>) {
    Object.keys(errors).forEach(k => delete errors[k])
    Object.assign(errors, found)
    const first = Object.keys(values).find(k => errors[k])
    if (!first) return true
    nextTick(() => document
      .querySelector<HTMLElement>(`[data-field="${first}"] :is(input, select, textarea, button):not(:disabled)`)?.focus())
    return false
  }

  // POST (new) or PATCH (edit), then close the pop-up, highlight the row and show the message
  async function send(table: TableName, body: Record<string, unknown>, id: number | undefined, message: string) {
    busy.value = true
    formError.value = ''
    try {
      const row = await store.save(table, body, id)
      saved(message, `${table}:${row[PRIMARY_KEYS[table]]}`)
      return row
    } catch (e: any) {
      formError.value = e?.data?.message || e?.statusMessage || 'Could not save. Please check your connection and try again.'
      return null
    } finally {
      busy.value = false
    }
  }

  // open the page of the table that holds the saved row, so the person can see it
  function goToRow(pageKey: string, rows: unknown[], match: (row: any) => boolean, perPage = 5) {
    const i = rows.findIndex(match)
    if (i >= 0) store.pages[pageKey] = Math.floor(i / perPage) + 1
  }

  return { store, close, busy, formError, errors, check, send, goToRow }
}
