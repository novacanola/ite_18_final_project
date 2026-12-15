<script setup lang="ts">
// The pop-up shell: title, two panes (the form and a side panel), and the Cancel / Submit buttons.
// Uses the browser's own <dialog>, which already traps the keyboard focus and closes with Esc.
defineProps<{
  title: string; subtitle: string; submitLabel: string
  formTitle: string; asideTitle: string
  busy?: boolean; blocked?: boolean; error?: string
}>()
const emit = defineEmits<{ submit: []; close: [] }>()

const dialog = ref<HTMLDialogElement>()

onMounted(() => {
  dialog.value?.showModal()
  document.body.style.overflow = 'hidden'
  dialog.value?.querySelector<HTMLElement>('[data-field] :is(input, select, textarea, button):not(:disabled)')?.focus()
})
onUnmounted(() => { document.body.style.overflow = '' })
</script>

<template>
  <dialog
    ref="dialog" aria-labelledby="modal-title"
    class="m-auto w-[min(960px,calc(100vw-1.5rem))] overflow-hidden rounded-3xl bg-paper p-0 text-ink shadow-2xl backdrop:bg-brand/60 backdrop:backdrop-blur-sm"
    @cancel.prevent="emit('close')" @mousedown.self="emit('close')"
  >
    <form class="flex max-h-[calc(100dvh-1.5rem)] flex-col" novalidate @submit.prevent="emit('submit')">
      <header class="flex items-start justify-between gap-4 px-6 pb-2 pt-5">
        <div>
          <h2 id="modal-title" class="text-3xl font-bold italic">{{ title }}</h2>
          <p class="text-muted">{{ subtitle }}</p>
        </div>
        <button type="button" aria-label="Close" class="grid size-11 shrink-0 place-items-center rounded-full hover:bg-sand" @click="emit('close')">
          <UiAppIcon name="x" />
        </button>
      </header>

      <div class="grid flex-1 gap-5 overflow-y-auto px-6 py-3 md:grid-cols-[1.15fr_1fr]">
        <section class="rounded-3xl bg-cream p-5">
          <h3 class="mb-3 text-xl font-semibold">{{ formTitle }}</h3>
          <slot />
        </section>
        <section class="rounded-3xl bg-cream p-5" aria-live="polite">
          <h3 class="mb-3 text-xl font-semibold">{{ asideTitle }}</h3>
          <slot name="aside" />
        </section>
      </div>

      <footer class="flex flex-wrap items-center justify-end gap-3 px-6 pb-5 pt-3">
        <p v-if="error" role="alert" class="mr-auto font-medium text-danger">{{ error }}</p>
        <button type="button" class="btn" @click="emit('close')">Cancel</button>
        <button type="submit" class="btn btn-solid" :disabled="busy || blocked">{{ busy ? 'Saving…' : submitLabel }}</button>
      </footer>
    </form>
  </dialog>
</template>
