<script setup lang="ts">
const store = useMiningStore()
const { dialog } = useDialog()

// opened with an id = editing that category
const editing = store.db.equipment_categories.find(c => c.category_id === dialog.value?.id)

const v = reactive({
  category_name: editing?.category_name ?? '',
  description: editing?.description ?? ''
})
const { errors, busy, formError, check, send, goToRow, close } = useFormDialog(v)

const machineCount = editing ? store.db.equipment.filter(e => store.categoryOf(e.equipment_id)?.category_id === editing.category_id).length : 0

async function submit() {
  const found: Record<string, string> = {}
  const name = v.category_name.trim()
  if (!name) found.category_name = 'Enter the category name.'
  else if (store.db.equipment_categories.some(c => c.category_id !== editing?.category_id && c.category_name.toLowerCase() === name.toLowerCase())) found.category_name = 'A category with that name already exists.'
  if (!check(found)) return

  const row = await send('equipment_categories', { category_name: name, description: v.description.trim() },
    editing?.category_id, editing ? `Category updated: ${name}` : `Category added: ${name}`)
  if (row) goToRow('categories', store.db.equipment_categories, c => c.category_id === row.category_id)
}
</script>

<template>
  <UiModal
    :title="editing ? 'Edit Category' : 'Add Category'" :subtitle="editing ? `Update ${editing.category_name}` : 'Add a way to classify equipment'"
    :submit-label="editing ? 'Save Changes' : 'Add Category'" form-title="Category details" aside-title="Preview"
    :busy="busy" :error="formError" @submit="submit" @close="close"
  >
    <UiField v-slot="a" name="category_name" label="Category name" required :error="errors.category_name">
      <input v-bind="a" v-model="v.category_name" type="text" maxlength="100" placeholder="e.g. Excavator">
    </UiField>
    <UiField v-slot="a" name="description" label="Description" :count="`${v.description.length}/500`">
      <textarea v-bind="a" v-model="v.description" maxlength="500" placeholder="What kind of machines belong here? (optional)" />
    </UiField>

    <template #aside>
      <p class="text-2xl font-semibold" :class="{ 'text-muted': !v.category_name.trim() }">{{ v.category_name.trim() || 'Category name' }}</p>
      <p class="mt-1" :class="{ 'text-muted': !v.description.trim() }">{{ v.description.trim() || 'No description yet' }}</p>
      <p v-if="editing" class="mt-4 text-muted">{{ machineCount }} {{ machineCount === 1 ? 'machine uses' : 'machines use' }} this category.</p>
    </template>
  </UiModal>
</template>
