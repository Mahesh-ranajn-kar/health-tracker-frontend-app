<template>
  <section class="weekly-goals" aria-labelledby="dashboard-goals-title">
    <header class="goals-heading">
      <div>
        <h2 id="dashboard-goals-title">Weekly goals</h2>
        <p v-if="summary">{{ formatWeekRange(summary.weekStart) }}</p>
      </div>
      <span v-if="summary?.totalGoals">{{ summary.completedGoals }} of {{ summary.totalGoals }} completed</span>
    </header>

    <a-alert v-if="error" type="error" message="Could not load weekly goals." show-icon>
      <template #action><a-button size="small" @click="emit('retry')">Retry</a-button></template>
    </a-alert>
    <a-skeleton v-else-if="loading" active :title="false" :paragraph="{ rows: 3 }" />
    <template v-else-if="summary?.goals.length">
      <a-card v-if="groups.length" title="Progress by goal type">
        <p class="chart-caption">Average progress (%) across this week’s goals</p>
        <div class="goal-chart"><BaseChart :config="chart" :label="chartLabel" /></div>
      </a-card>
      <div class="goal-grid">
        <GoalCard v-for="goal in summary.goals" :key="goal.id" :goal="goal" />
      </div>
    </template>
    <a-card v-else><p class="goals-empty">No goals set for this week.</p></a-card>
  </section>
</template>

<script setup>
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { formatWeekRange, METRIC_OPTIONS } from '../../pages/goals/goalUtils.js'
import { usePulseStore } from '../../stores/pulse.js'
import BaseChart from '../chart/BaseChart.vue'
import { goalTypeConfig } from '../chart/chartConfigs.js'
import GoalCard from './GoalCard.vue'

const props = defineProps({
  summary: { type: Object, default: null },
  loading: Boolean,
  error: Boolean
})
const emit = defineEmits(['retry'])
const { activeBrandColor, darkMode } = storeToRefs(usePulseStore())
const groups = computed(() => METRIC_OPTIONS.flatMap(({ value, label }) => {
  const matching = props.summary?.goals.filter(goal => goal.metric === value) ?? []
  if (!matching.length) return []
  const progress = matching.reduce((total, goal) => total + goal.progressPercent, 0)
  return [{ label, total: matching.length, average: Math.round(progress / matching.length) }]
}))
const chart = computed(() => goalTypeConfig(groups.value, {
  color: activeBrandColor.value,
  text: darkMode.value ? '#94a3b8' : '#64748b',
  grid: darkMode.value ? '#273449' : '#e2e8f0'
}))
const chartLabel = computed(() =>
  `Average weekly goal progress by type. ${groups.value.map(group => `${group.label}: ${group.average}% across ${group.total} ${group.total === 1 ? 'goal' : 'goals'}`).join('. ')}.`
)
</script>

<style scoped>
.weekly-goals, .goal-grid { display: grid; gap: 16px; }
.weekly-goals { grid-template-columns: minmax(0, 1fr); }
.goal-grid { grid-template-columns: repeat(auto-fit, minmax(min(272px, 100%), 1fr)); }
.goals-heading { display: flex; justify-content: space-between; align-items: baseline; flex-wrap: wrap; gap: 8px; }
.goals-heading h2 { margin: 0 0 3px; font-size: 18px; line-height: 1.35; }
.goals-heading p, .goals-heading span, .chart-caption, .goals-empty { margin: 0; color: var(--pt-muted); font-size: 13px; }
.goal-chart { position: relative; height: 160px; }
.chart-caption { margin-bottom: 8px; }
</style>
