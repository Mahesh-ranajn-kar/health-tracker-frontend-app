<template>
  <a-card class="accounts-card" title="User accounts">
    <a-alert v-if="error" type="error" message="Could not load user accounts." show-icon>
      <template #action><a-button size="small" @click="emit('retry')">Retry</a-button></template>
    </a-alert>
    <a-skeleton v-else-if="loading" active :title="false" :paragraph="{ rows: 4 }" />
    <template v-else>
      <dl class="account-counts">
        <div><dt>Total accounts</dt><dd>{{ formatCount.format(users.length) }}</dd></div>
        <div><dt>Active accounts</dt><dd>{{ formatCount.format(activeCount) }}</dd></div>
        <div><dt>Inactive accounts</dt><dd>{{ formatCount.format(users.length - activeCount) }}</dd></div>
      </dl>

      <a-table
        :columns="columns"
        :data-source="orderedUsers"
        :pagination="{ pageSize: 5, hideOnSinglePage: true, showSizeChanger: false }"
        row-key="id"
        table-layout="fixed"
        size="small"
        :locale="{ emptyText: 'No user accounts' }"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'account'">
            <strong class="account-name">{{ record.name }}</strong>
            <span class="account-email">{{ record.email }}</span>
          </template>
          <template v-else-if="column.key === 'role'">
            <a-tag :color="record.roleName === 'Admin' ? 'purple' : 'default'">{{ record.roleName }}</a-tag>
          </template>
          <template v-else-if="column.key === 'status'">
            <span :class="{ 'active-status': record.isActive }">{{ record.isActive ? 'Active' : 'Inactive' }}</span>
          </template>
        </template>
      </a-table>
    </template>
  </a-card>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  users: { type: Array, required: true },
  loading: Boolean,
  error: Boolean
})
const emit = defineEmits(['retry'])

const columns = [
  { title: 'Account', key: 'account' },
  { title: 'Role', key: 'role', width: '21%' },
  { title: 'Status', key: 'status', width: '28%' }
]
const formatCount = new Intl.NumberFormat()
const activeCount = computed(() => props.users.filter(user => user.isActive).length)
const orderedUsers = computed(() => [...props.users].sort((a, b) => a.name.localeCompare(b.name) || a.id - b.id))
</script>

<style scoped>
.account-counts {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(130px, 100%), 1fr));
  gap: 12px;
  margin: 0 0 18px;
}
.account-counts div {
  padding: 12px 16px;
  border: 1px solid var(--pt-border);
  border-radius: 10px;
}
.account-counts dt, .account-email { color: var(--pt-muted); font-size: 12px; }
.account-counts dd { margin: 2px 0 0; font-size: 23px; font-weight: 700; }
.account-name, .account-email { display: block; overflow-wrap: anywhere; }
.active-status { font-weight: 600; }
.accounts-card :deep(.ant-table) { overflow-wrap: anywhere; }
@media (max-width: 480px) {
  .accounts-card :deep(.ant-card-body) { padding: 14px; }
  .accounts-card :deep(.ant-table-cell) { padding-inline: 5px; }
  .accounts-card :deep(.ant-tag) { margin-inline-end: 0; padding-inline: 3px; white-space: normal; }
}
</style>
