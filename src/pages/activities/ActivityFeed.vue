<template>
  <section>
    <div class="page-heading page-toolbar">
      <div>
        <h2>Activity Feed &amp; Logs</h2>
        <p>Every activity that is created or changes status, newest first.</p>
      </div>
      <UserSelect v-if="isAdmin" @change="load" />
    </div>

    <a-card :bordered="false" class="feed-filter-card">
      <a-space wrap>
        <a-segmented v-model:value="categoryFilter" :options="[{label:'All',value:'all'},{label:'Fitness',value:'fitness'},{label:'Work',value:'work'},{label:'Social',value:'social'}]" />
      </a-space>
      <a-input v-model:value="search" allow-clear placeholder="Search the log by activity or message..." class="feed-search">
        <template #prefix><i class="fa-solid fa-magnifying-glass" /></template>
      </a-input>
    </a-card>

    <a-card :bordered="false">
      <a-alert v-if="error" type="error" :message="error" show-icon class="feed-error" />
      <a-list item-layout="horizontal" :loading="loading" :data-source="filteredLogs" :locale="{ emptyText: 'No log entries yet. Create an activity or change its status.' }">
        <template #renderItem="{ item }">
          <a-list-item>
            <a-list-item-meta :title="item.message">
              <template #description>
                <span>{{ item.userName }} · {{ item.category }}</span>
                <span v-if="item.fromStatus" class="status-change">
                  <a-tag :color="statusColor(item.fromStatus)">{{ statusLabel(item.fromStatus) }}</a-tag>
                  <i class="fa-solid fa-arrow-right" />
                  <a-tag :color="statusColor(item.toStatus)">{{ statusLabel(item.toStatus) }}</a-tag>
                </span>
                <a-tag v-else :color="statusColor(item.toStatus)" class="status-change">{{ statusLabel(item.toStatus) }}</a-tag>
              </template>
              <template #avatar>
                <a-avatar :style="logColors(item)"><i :class="logIcon(item)" /></a-avatar>
              </template>
            </a-list-item-meta>
            <template #actions><span class="activity-time">{{ formatDateTime(item.createdAt) }}</span></template>
          </a-list-item>
        </template>
      </a-list>
    </a-card>
  </section>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { storeToRefs } from 'pinia'
import UserSelect from '../../components/common/UserSelect.vue'
import { useActivityLogStore } from './activityLog.store.js'
import { logColors, logIcon, statusColor, statusLabel } from './activityStatus.js'
import { formatDateTime } from '../../utils/utils.js'
import { useViewUserStore } from '../../stores/viewUser.js'

const viewUser = useViewUserStore()
viewUser.init()
const { isAdmin } = storeToRefs(viewUser)

const store = useActivityLogStore()
const { logs, loading, error } = storeToRefs(store)

const categoryFilter = ref('all')
const search = ref('')

const filteredLogs = computed(() => {
  const query = search.value.trim().toLowerCase()
  return logs.value.filter((log) => {
    const matchesCategory = categoryFilter.value === 'all' || String(log.category).toLowerCase() === categoryFilter.value
    const matchesSearch = !query || `${log.activityName} ${log.message}`.toLowerCase().includes(query)
    return matchesCategory && matchesSearch
  })
})

const load = () => store.fetchLogs(100)
onMounted(load)
</script>

<style scoped>
.page-toolbar { display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap; }
.feed-filter-card { margin-bottom: 16px; }
.feed-search { max-width: 480px; margin-top: 16px; }
.feed-error { margin-bottom: 16px; }
.status-change { margin-left: 10px; }
.status-change i { font-size: 11px; color: var(--pt-muted); margin: 0 2px; }
.activity-time { font-size: 12px; color: var(--pt-muted); }
</style>
