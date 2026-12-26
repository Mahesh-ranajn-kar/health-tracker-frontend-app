<template>
  <section class="dashboard" aria-labelledby="dashboard-title">
    <header class="overview-heading">
      <h1 id="dashboard-title">Activity dashboard</h1>
      <div v-if="isAdmin" class="overview-actions"><UserSelect /></div>
    </header>

    <a-alert v-if="needsSignIn" type="warning" message="Your session expired. Sign in again to reload the dashboard." show-icon>
      <template #action><RouterLink :to="{ name: 'login' }">Sign in</RouterLink></template>
    </a-alert>

    <section class="activity-overview" aria-labelledby="activity-summary-title">
      <div class="section-heading">
        <div>
          <h2 id="activity-summary-title">Activity summary</h2>
          <p>{{ dateRange }}</p>
        </div>
        <a-segmented v-model:value="period" :options="periods" aria-label="Activity period" />
      </div>

      <a-alert v-if="activityState.error" type="error" message="Could not load activity totals." show-icon>
        <template #action><a-button size="small" @click="reload">Retry</a-button></template>
      </a-alert>
      <a-skeleton v-else-if="activityState.loading" active :title="false" :paragraph="{ rows: 4 }" />

      <template v-else>
        <div class="metric-grid">
          <a-card v-for="stat in stats" :key="stat.label" class="metric-card" size="small">
            <div class="metric-content">
              <div>
                <span class="metric-label">{{ stat.label }}</span>
                <strong class="metric-value">{{ formatNumber.format(stat.value) }} <small v-if="stat.unit">{{ stat.unit }}</small></strong>
              </div>
              <span class="metric-icon" :class="stat.tone"><i :class="stat.icon" aria-hidden="true" /></span>
            </div>
          </a-card>
        </div>

        <div class="chart-grid">
          <a-card title="Daily activity trend">
            <template #extra><span class="chart-unit">Completions</span></template>
            <div class="trend-chart">
              <BaseChart :config="trendChart" :label="trendDescription" />
            </div>
            <p v-if="!metrics.completed" class="card-caption">No completed activities in this period.</p>
          </a-card>
          <a-card title="Activity by category">
            <div class="category-chart">
              <BaseChart
                v-if="metrics.completed"
                :config="categoryChart"
                label="Distribution of completed activities by category"
              />
              <div v-else class="empty-ring" aria-hidden="true" />
              <div class="category-total" aria-hidden="true">
                <strong>{{ formatNumber.format(metrics.completed) }}</strong>
                <span>completed</span>
              </div>
            </div>
            <ul v-if="metrics.completed" class="category-legend">
              <li v-for="category in metrics.categories" :key="category.name">
                <span class="category-dot" :style="{ backgroundColor: category.color }" aria-hidden="true" />
                <span>{{ category.name }}</span>
                <strong>{{ formatNumber.format(category.count) }}</strong>
              </li>
            </ul>
            <p v-else class="card-caption category-empty">Category totals appear after an activity is completed.</p>
          </a-card>
        </div>
      </template>
    </section>

    <DashboardUserAccounts
      v-if="isAdmin"
      :users="users"
      :loading="usersLoading"
      :error="usersError"
      @retry="viewUser.loadUsers()"
    />

    <GoalsProgressWidget :summary="goalState.data" :loading="goalState.loading" :error="goalState.error" @retry="reload" />

    <a-card title="Recent activity">
      <a-alert v-if="logState.error" type="error" message="Could not load recent activity." show-icon>
        <template #action><a-button size="small" @click="reload">Retry</a-button></template>
      </a-alert>
      <a-skeleton v-else-if="logState.loading" active :title="false" :paragraph="{ rows: 3 }" />
      <a-list v-else :data-source="logState.data" :locale="{ emptyText: 'No activity recorded yet' }">
        <template #renderItem="{ item }">
          <a-list-item>
            <a-list-item-meta>
              <template #avatar>
                <a-avatar :style="logColors(item)"><i :class="logIcon(item)" aria-hidden="true" /></a-avatar>
              </template>
              <template #title>{{ item.message }}</template>
              <template #description>{{ item.category }} · {{ formatDateTime(item.createdAt) }}</template>
            </a-list-item-meta>
          </a-list-item>
        </template>
      </a-list>
    </a-card>
  </section>
</template>

<script setup>
import { computed, ref, shallowRef, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { usePulseStore } from '../../stores/pulse.js'
import { useViewUserStore } from '../../stores/viewUser.js'
import BaseChart from '../../components/chart/BaseChart.vue'
import { categoryConfig, trendConfig } from '../../components/chart/chartConfigs.js'
import UserSelect from '../../components/common/UserSelect.vue'
import GoalsProgressWidget from '../../components/goals/GoalsProgressWidget.vue'
import { activityService } from '../activities/activityService.js'
import { logColors, logIcon } from '../activities/activityStatus.js'
import { goalService } from '../goals/goalService.js'
import { parseISODate, weekStartOf } from '../goals/goalUtils.js'
import DashboardUserAccounts from './DashboardUserAccounts.vue'
import { summarizeActivities } from './dashboardMetrics.js'
import { formatDateTime } from '../../utils/utils.js'

const viewUser = useViewUserStore()
viewUser.init()
const { isAdmin, selectedUserId, users, usersLoading, usersError } = storeToRefs(viewUser)
const { activeBrandColor, darkMode } = storeToRefs(usePulseStore())
const scopedUserId = computed(() => isAdmin.value ? selectedUserId.value : undefined)
const period = ref(7)
const periods = [{ label: 'Last 7 days', value: 7 }, { label: 'Last 30 days', value: 30 }, { label: 'All', value: 'all' }]
const today = ref(new Date())
const refreshCount = ref(0)
const initialState = { data: null, loading: true, error: false, unauthorized: false }
const activityState = shallowRef(initialState)
const logState = shallowRef(initialState)
const goalState = shallowRef(initialState)
const needsSignIn = computed(() => [activityState, logState, goalState].some(state => state.value.unauthorized))

function reload() {
  refreshCount.value += 1
}

watch([scopedUserId, refreshCount], ([userId], _, onCleanup) => {
  let current = true
  onCleanup(() => { current = false })
  today.value = new Date()

  async function load(state, request, valid) {
    state.value = initialState
    try {
      const result = await request()
      if (!result?.success || !valid(result.data)) throw new Error('Invalid dashboard response')
      if (current) state.value = { ...initialState, data: result.data, loading: false }
    } catch (error) {
      if (current) {
        state.value = { ...initialState, loading: false, error: true, unauthorized: error.response?.status === 401 }
      }
    }
  }

  load(activityState, () => activityService.getActivities(userId), Array.isArray)
  load(logState, () => activityService.getActivityLogs({ userId, limit: 4 }), Array.isArray)
  load(goalState, () => goalService.getSummary(weekStartOf(today.value), userId), data => Array.isArray(data?.goals))
}, { immediate: true })

const metrics = computed(() => summarizeActivities(activityState.value.data ?? [], period.value, today.value))
const formatDay = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
const formatNumber = new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 })
const dateRange = computed(() => `${period.value === 'all' ? 'All time · ' : ''}${formatDay.formatRange(parseISODate(metrics.value.start), parseISODate(metrics.value.end))}`)
const stats = computed(() => [
  { label: 'Completed activities', value: metrics.value.completed, tone: 'indigo', icon: 'fa-solid fa-check' },
  { label: 'In progress', value: metrics.value.inProgress, tone: 'teal', icon: 'fa-solid fa-play' },
  { label: 'Incomplete (to do)', value: metrics.value.incomplete, tone: 'amber', icon: 'fa-regular fa-circle' },
  { label: 'Active minutes', value: metrics.value.minutes, unit: 'min', tone: 'teal', icon: 'fa-regular fa-clock' },
  { label: 'Calories logged', value: metrics.value.calories, unit: 'kcal', tone: 'amber', icon: 'fa-solid fa-fire' },
  { label: 'Active days', value: metrics.value.activeDays, tone: 'violet', icon: 'fa-regular fa-calendar' }
])

const trendChart = computed(() => trendConfig(metrics.value.daily, {
  color: activeBrandColor.value,
  fill: `${activeBrandColor.value}55`,
  text: darkMode.value ? '#94a3b8' : '#64748b',
  grid: darkMode.value ? '#273449' : '#e2e8f0'
}))
const categoryChart = computed(() => categoryConfig(metrics.value.categories))
const trendDescription = computed(() => {
  const days = metrics.value.daily.filter(day => day.count > 0)
  if (!days.length) return 'Completed activities by day. Zero completions in this period.'
  return `Completed activities by day. ${days.map(({ day, count }) => `${formatDay.format(parseISODate(day))}: ${count}`).join(', ')}.`
})
</script>

<style scoped>
.dashboard, .activity-overview { display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; }
.dashboard { margin: 0 auto; max-width: 1440px; gap: 22px; }
.overview-heading, .section-heading, .overview-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 14px;
}
.overview-heading {
  padding: 2px 0 16px;
  border-bottom: 1px solid var(--pt-border);
}
.overview-heading h1 {
  margin: 0;
  font-size: clamp(24px, 3vw, 34px);
  line-height: 1.15;
  letter-spacing: -.035em;
}
.section-heading p, .card-caption {
  margin: 0;
  color: var(--pt-muted);
  font-size: 13px;
}
.overview-actions { justify-content: flex-start; min-width: 0; }
.overview-actions :deep(.user-select) { flex-wrap: wrap; max-width: 100%; }
.overview-actions :deep(.user-select-input) { min-width: min(220px, 100%); }
.section-heading h2 {
  margin: 0 0 3px;
  font-size: 18px;
  line-height: 1.35;
}
.metric-grid, .chart-grid { display: grid; gap: 16px; min-width: 0; }
.metric-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
.chart-grid { grid-template-columns: minmax(0, 2fr) minmax(0, 1fr); }
.metric-content {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
  padding: 6px;
}
.metric-label { color: var(--pt-muted); font-weight: 600; font-size: 13px; }
.metric-value {
  display: block;
  margin-top: 6px;
  color: var(--pt-text);
  font-size: 28px;
  line-height: 1.1;
  font-variant-numeric: tabular-nums;
  overflow-wrap: anywhere;
}
.metric-value small { color: var(--pt-muted); font-size: 13px; font-weight: 500; }
.metric-icon {
  display: grid;
  place-items: center;
  flex: 0 0 36px;
  height: 36px;
  border-radius: 10px;
  background: color-mix(in srgb, currentColor 13%, transparent);
}
.indigo { color: var(--pt-primary); }
.teal { color: #0d9488; }
.amber { color: #d97706; }
.violet { color: #8b5cf6; }
.chart-unit { color: var(--pt-muted); font-size: 12px; }
.card-caption { margin-top: 12px; }
.trend-chart { position: relative; height: 260px; }
.category-chart { position: relative; height: 168px; }
.empty-ring {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 140px;
  height: 140px;
  transform: translate(-50%, -50%);
  border: 17px solid var(--pt-border);
  border-radius: 50%;
}
.category-empty { text-align: center; }
.category-total {
  position: absolute;
  inset: 0;
  display: grid;
  place-content: center;
  text-align: center;
  pointer-events: none;
}
.category-total strong { color: var(--pt-text); font-size: 22px; line-height: 1.2; }
.category-total span { color: var(--pt-muted); font-size: 11px; }
.category-legend { list-style: none; padding: 0; margin: 16px 0 0; }
.category-legend li {
  display: grid;
  grid-template-columns: 10px minmax(0, 1fr) auto;
  align-items: center;
  gap: 8px;
  padding: 4px 0;
  overflow-wrap: anywhere;
}
.category-dot { width: 8px; height: 8px; border-radius: 50%; }
@media (max-width: 1100px) {
  .metric-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 760px) {
  .chart-grid { grid-template-columns: minmax(0, 1fr); }
}
@media (max-width: 480px) {
  .chart-unit { display: none; }
  .metric-grid { grid-template-columns: minmax(0, 1fr); }
}
</style>
