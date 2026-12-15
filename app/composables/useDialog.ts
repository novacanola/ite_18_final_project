// Remembers which pop-up form is open
export type DialogName = 'equipment' | 'assign' | 'schedule' | 'user' | 'inspection' | 'record' | 'site' | 'category'

// id = the row being edited (or, for assign/schedule, the equipment)
// equipmentId = equipment to pre-select in a new form, scheduleId = the scheduled service a new record is for
export interface DialogState { name: DialogName; id?: number; equipmentId?: number; scheduleId?: number }

export function useDialog() {
  const dialog = useState<DialogState | null>('dialog', () => null)
  const toast = useState('toast', () => '')
  const flash = useState('flash', () => '') // "table:id" of the row to highlight

  function notify(message: string) {
    toast.value = message
    setTimeout(() => { toast.value = '' }, 2500)
  }

  return {
    dialog, toast, flash, notify,
    open: (name: DialogName, id?: number, equipmentId?: number, scheduleId?: number) => { dialog.value = { name, id, equipmentId, scheduleId } },
    close: () => { dialog.value = null },
    saved(message: string, key: string) {
      dialog.value = null
      flash.value = key
      notify(message)
      setTimeout(() => { flash.value = '' }, 2500)
    }
  }
}
