<template>
  <div class="user-select">
    <span class="user-select-label"><i class="fa-regular fa-user" /> Viewing</span>
    <a-select
      :value="selectedUserId"
      :options="options"
      :loading="usersLoading"
      aria-label="Viewing account"
      :disabled="!isAdmin"
      show-search
      option-filter-prop="label"
      class="user-select-input"
      @change="onChange"
    />
  </div>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import { useViewUserStore } from '../../stores/viewUser.js'

const emit = defineEmits(['change'])
const store = useViewUserStore()
const { users, usersLoading, selectedUserId, isAdmin, ownerId } = storeToRefs(store)

const options = computed(() =>
  users.value.map((u) => ({
    value: u.id,
    label: `${u.name}${u.id === ownerId.value ? ' (me)' : ''}`
  }))
)

function onChange(id) {
  store.select(id)
  emit('change', id)
}

onMounted(() => store.loadUsers())
</script>

<style scoped>
.user-select { display: inline-flex; align-items: center; gap: 8px; }
.user-select-label { color: var(--pt-muted); font-size: 12px; font-weight: 600; text-transform: uppercase; white-space: nowrap; }
.user-select-input { min-width: 220px; }
</style>
