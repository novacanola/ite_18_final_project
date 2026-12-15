<script setup lang="ts">
// One labelled form field with its error message.
// Use:  <UiField name="email" label="Email" required :error="errors.email" v-slot="a"><input v-bind="a" v-model="v.email"></UiField>
// (v-bind="a" gives the input its id and the aria attributes). For a group of buttons add the "group" prop and skip v-slot.
const props = defineProps<{ name: string; label: string; error?: string; required?: boolean; count?: string; group?: boolean }>()

const inputId = computed(() => `f-${props.name}`)
const errorId = computed(() => `${inputId.value}-err`)
const attrs = computed(() => ({
  id: inputId.value,
  'aria-invalid': props.error ? true : undefined,
  'aria-describedby': props.error ? errorId.value : undefined
}))
</script>

<template>
  <div
    class="mb-4" :data-field="name" :role="group ? 'radiogroup' : undefined"
    :aria-labelledby="group ? `${inputId}-label` : undefined" :aria-describedby="group && error ? errorId : undefined"
  >
    <div class="mb-1 flex items-baseline justify-between gap-3">
      <component :is="group ? 'span' : 'label'" :id="`${inputId}-label`" :for="group ? undefined : inputId" class="font-medium">
        {{ label }}<template v-if="required"><span aria-hidden="true" class="text-danger"> *</span><span class="sr-only"> (required)</span></template>
      </component>
      <span v-if="count" class="text-sm text-muted">{{ count }}</span>
    </div>
    <slot v-bind="attrs" />
    <p v-if="error" :id="errorId" class="mt-1 text-sm font-medium text-danger">{{ error }}</p>
  </div>
</template>
