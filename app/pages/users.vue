<script setup lang="ts">
definePageMeta({ middleware: 'permission', permission: 'manageUsers' })
const store = useMiningStore()
const { can } = useCurrentUser()
const { open } = useDialog()

const columns = [
  { key: 'full_name', label: 'Name' }, { key: 'email', label: 'Email' }, { key: 'role', label: 'Role' },
  { key: 'status', label: 'Status' }, { key: 'created', label: 'Created' }, { key: 'actions', label: 'Actions' }
]
</script>

<template>
  <div>
    <UiPageHeader title="Users" subtitle="People who can sign in and their roles" :crumbs="[{ label: 'Dashboard', to: '/' }, { label: 'Users' }]">
      <button v-if="can('manageUsers')" class="btn btn-solid" @click="open('user')">+ Add User</button>
    </UiPageHeader>

    <section v-if="can('manageUsers')" class="card">
      <UiDataTable :columns="columns" :rows="store.db.users" row-key="user_id" caption="Users" page-key="users" flash-table="users">
        <template #role="{ row }">{{ store.roleName(row.role_id) }}</template>
        <template #status="{ row }"><UiStatusBadge :label="row.is_active ? 'Active' : 'Inactive'" /></template>
        <template #created="{ row }">{{ formatDate(row.created_at) }}</template>
        <template #actions="{ row }">
          <button type="button" :aria-label="`Edit ${row.full_name}`" class="grid size-11 place-items-center rounded-full hover:bg-sand" @click="open('user', row.user_id)">
            <UiAppIcon name="edit" />
          </button>
        </template>
      </UiDataTable>
    </section>

    <section v-else class="card">
      <p class="text-lg text-muted">Only an Admin can manage users.</p>
    </section>
  </div>
</template>
