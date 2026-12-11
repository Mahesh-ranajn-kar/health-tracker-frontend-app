<template>
  <a-card :bordered="false" title="Weekly Goals Progress" class="goals-widget">
    <template #extra>
      <a-button type="link" @click="router.push({ name: 'goals' })">Manage Goals <i class="fa-solid fa-arrow-right" /></a-button>
    </template>

    <a-spin :spinning="loading">
      <div v-if="summary && summary.totalGoals" class="widget-layout">
        <div class="widget-overall">
          <a-progress type="circle" :percent="summary.averageProgress" :size="112" :stroke-color="{ '0%': '#4f46e5', '100%': '#8b5cf6' }" />
          <strong>{{ summary.completedGoals }} of {{ summary.totalGoals }} goals completed</strong>
          <span>{{ formatWeekRange(summary.weekStart) }}</span>
        </div>

        <div class="widget-goals">
          <div v-for="goal in visibleGoals" :key="goal.id" class="widget-goal">
            <div class="widget-goal-head">
              <span class="widget-goal-title">{{ goal.title }}</span>
              <span class="widget-goal-value">{{ goal.currentValue }} / {{ goal.targetValue }} {{ goal.unit }}</span>
            </div>
            <a-progress :percent="goal.progressPercent" :stroke-color="statusMeta(goal.status).stroke" :show-info="false" size="small" />
          </div>
          <a-button v-if="hiddenCount" type="link" class="more-link" @click="router.push({ name: 'goals' })">
            +{{ hiddenCount }} more {{ hiddenCount === 1 ? 'goal' : 'goals' }}
          </a-button>
        </div>
      </div>

      <a-empty v-else-if="!loading" description="No goals set for this week">
        <a-button type="primary" @click="router.push({ name: 'goals' })">Set a weekly goal</a-button>
      </a-empty>
    </a-spin>
  </a-card>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import { useRouter } from 'vue-router'
import { useGoalsStore } from '../../pages/goals/goals.store.js'
import { formatWeekRange, statusMeta } from '../../pages/goals/goalUtils.js'

const MAX_VISIBLE = 4
const router = useRouter()
const store = useGoalsStore()
const { summary, loading } = storeToRefs(store)

const visibleGoals = computed(() => (summary.value?.goals || []).slice(0, MAX_VISIBLE))
const hiddenCount = computed(() => Math.max(0, (summary.value?.goals?.length || 0) - MAX_VISIBLE))

onMounted(() => store.fetchSummary())
</script>

<style scoped>
.goals-widget { margin-bottom: 16px; }
.widget-layout { display: flex; align-items: center; gap: 32px; }
.widget-overall { display: flex; flex-direction: column; align-items: center; gap: 8px; min-width: 190px; text-align: center; }
.widget-overall strong { color: var(--pt-text); font-size: 13px; }
.widget-overall span { color: var(--pt-muted); font-size: 12px; }
.widget-goals { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 10px; }
.widget-goal-head { display: flex; justify-content: space-between; gap: 12px; font-size: 13px; }
.widget-goal-title { color: var(--pt-text); font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.widget-goal-value { color: var(--pt-muted); white-space: nowrap; }
.more-link { align-self: flex-start; padding-left: 0; }
@media (max-width: 640px) { .widget-layout { flex-direction: column; align-items: stretch; } }
</style>
