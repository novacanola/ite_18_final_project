<script setup lang="ts">
// Shows whichever pop-up form is open, and the little "saved" message
const { dialog, toast } = useDialog()

// remember the button that opened the pop-up, and give it the focus back once the pop-up has finished closing
let opener: Element | null = null
watch(dialog, (now, before) => { if (now && !before) opener = document.activeElement }, { flush: 'sync' })
const giveFocusBack = () => { if (opener instanceof HTMLElement && opener.isConnected) opener.focus() }
</script>

<template>
  <Transition name="dlg" @after-leave="giveFocusBack">
    <FormsInspection v-if="dialog?.name === 'inspection'" />
    <FormsEquipment v-else-if="dialog?.name === 'equipment'" />
    <FormsAssign v-else-if="dialog?.name === 'assign'" />
    <FormsSchedule v-else-if="dialog?.name === 'schedule'" />
    <FormsUser v-else-if="dialog?.name === 'user'" />
    <FormsRecord v-else-if="dialog?.name === 'record'" />
    <FormsSite v-else-if="dialog?.name === 'site'" />
    <FormsCategory v-else-if="dialog?.name === 'category'" />
  </Transition>

  <div role="status" class="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-4">
    <Transition name="toast">
      <p v-if="toast" class="rounded-full bg-brand px-6 py-3 text-white shadow-lg">{{ toast }}</p>
    </Transition>
  </div>
</template>
