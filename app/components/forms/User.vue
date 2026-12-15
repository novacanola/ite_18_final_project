<script setup lang="ts">
import { ROLE_ABILITIES } from '~~/shared/constants'

const store = useMiningStore()
const { dialog } = useDialog()

// when the pop-up was opened with an id, we are editing that user
const editing = store.db.users.find(u => u.user_id === dialog.value?.id)

const v = reactive({
  full_name: editing?.full_name ?? '',
  email: editing?.email ?? '',
  password: '',
  role: editing ? store.roleName(editing.role_id) : '',
  status: editing && !editing.is_active ? 'Inactive' : 'Active'
})
const { errors, busy, formError, check, send, goToRow, close } = useFormDialog(v)

const roleNames = store.db.roles.map(r => r.role_name)

async function submit() {
  const found: Record<string, string> = {}
  const email = v.email.trim()
  if (!v.full_name.trim()) found.full_name = 'Enter the full name.'
  if (!email) found.email = 'Enter an email address.'
  else if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) found.email = 'Enter a valid email, like name@example.com.'
  else if (store.db.users.some(u => u.user_id !== editing?.user_id && u.email.toLowerCase() === email.toLowerCase())) found.email = 'That email already has an account.'
  if (!editing) {
    if (!v.password) found.password = 'Enter a password for the new account.'
    else if (v.password.length < 8) found.password = 'Use at least 8 characters.'
  }
  if (!v.role) found.role = 'Choose a role.'
  if (!check(found)) return

  const role = store.db.roles.find(r => r.role_name === v.role)
  const row = await send('users', {
    full_name: v.full_name.trim(), email, role_id: role?.role_id, is_active: v.status === 'Active',
    ...(editing ? {} : { password: v.password })
  }, editing?.user_id, editing ? `User updated: ${v.full_name.trim()}` : `User added: ${v.full_name.trim()}`)
  if (!row) return

  goToRow('users', store.db.users, u => u.user_id === row.user_id)
}
</script>

<template>
  <UiModal
    :title="editing ? 'Edit User' : 'Add User'"
    :subtitle="editing ? `Update ${editing.full_name}'s account` : 'Create an account and choose what it can do'"
    :submit-label="editing ? 'Save Changes' : 'Add User'"
    form-title="Account details" aside-title="What this role can do"
    :busy="busy" :error="formError" @submit="submit" @close="close"
  >
    <UiField v-slot="a" name="full_name" label="Full name" required :error="errors.full_name">
      <input v-bind="a" v-model="v.full_name" type="text" maxlength="120" autocomplete="off">
    </UiField>
    <UiField v-slot="a" name="email" label="Email" required :error="errors.email">
      <input v-bind="a" v-model="v.email" type="email" maxlength="150" placeholder="name@example.com" autocomplete="off">
    </UiField>
    <UiField v-if="!editing" v-slot="a" name="password" label="Password" required :error="errors.password">
      <input v-bind="a" v-model="v.password" type="password" maxlength="250" autocomplete="new-password">
    </UiField>
    <UiField name="role" label="Role" required group :error="errors.role">
      <UiChoiceGroup v-model="v.role" :options="roleNames" />
    </UiField>
    <UiField name="status" label="Account status" required group>
      <UiChoiceGroup v-model="v.status" :options="['Active', 'Inactive']" />
    </UiField>

    <template #aside>
      <template v-if="v.role">
        <p class="text-lg font-semibold">{{ v.role }}</p>
        <ul class="mt-2 list-disc space-y-1 pl-5">
          <li v-for="item in ROLE_ABILITIES[v.role]" :key="item">{{ item }}</li>
        </ul>
      </template>
      <p v-else class="text-muted">Choose a role to see what it can do.</p>
      <p class="mt-4 text-muted">The password you set here is stored securely (hashed) by the backend. Share it with the person privately.</p>
    </template>
  </UiModal>
</template>
