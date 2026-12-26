<template>
  <a-card :bordered="false" class="goal-card">
    <div class="goal-head">
      <div class="goal-title">
        <span class="goal-type">{{ metricLabel }}</span>
        <h3>{{ goal.title }}</h3>
        <p v-if="showWeek">{{ formatWeekRange(goal.weekStart) }}</p>
        <p v-if="goal.description">{{ goal.description }}</p>
      </div>
      <a-tag :color="status.color">{{ status.label }}</a-tag>
    </div>

    <div class="goal-progress">
      <div class="goal-numbers">
        <span><strong>{{ goal.currentValue }}</strong> / {{ goal.targetValue }} {{ goal.unit }}</span>
        <em>{{ goal.progressPercent }}%</em>
      </div>
      <a-progress :percent="goal.progressPercent" :stroke-color="status.stroke" :show-info="false" />
      <small>{{ goalHint(goal) }}</small>
    </div>

    <GoalAnalyticsPanel :goal="goal" />

    <div class="goal-activities">
      <span class="section-label">
        <i :class="grouped ? 'fa-solid fa-link' : 'fa-solid fa-circle-check'" aria-hidden="true" />
        {{ grouped ? 'Grouped activities' : 'Completed in goal week' }} ({{ activities.length }})
      </span>
      <div v-if="activities.length" class="chip-row">
        <a-tag
          v-for="activity in activities"
          :key="activity.id"
          :closable="editable && grouped"
          :color="grouped ? statusColor(activity.status) : 'success'"
          @close="unlink($event, activity.id)"
        >
          {{ activity.name }} · {{ grouped ? statusLabel(activity.status) : `+${activity.contribution} ${goal.unit}` }}
        </a-tag>
      </div>
      <span v-else class="muted">{{ grouped ? 'No grouped activities yet.' : 'Completed activities count automatically.' }}</span>
    </div>

    <div class="goal-foot">
      <span class="reminder-text">
        <i :class="goal.reminderEnabled ? 'fa-regular fa-bell' : 'fa-regular fa-bell-slash'" aria-hidden="true" />
        {{ reminderSummary(goal) }}
      </span>
      <slot name="actions" />
    </div>
  </a-card>
</template>

<script setup>
import { computed } from 'vue'
import GoalAnalyticsPanel from './GoalAnalyticsPanel.vue'
import { statusColor, statusLabel } from '../../pages/activities/activityStatus.js'
import { METRIC_OPTIONS, formatWeekRange, goalHint, reminderSummary, statusMeta } from '../../pages/goals/goalUtils.js'

const props = defineProps({
  goal: { type: Object, required: true },
  editable: Boolean,
  showWeek: Boolean
})
const emit = defineEmits(['unlink'])
const grouped = computed(() => props.goal.metric === 'ACTIVITIES')
const activities = computed(() => props.goal.activities ?? [])
const status = computed(() => statusMeta(props.goal.status))
const metricLabel = computed(() => METRIC_OPTIONS.find(option => option.value === props.goal.metric)?.label ?? props.goal.metric)

function unlink(event, id) {
  event.preventDefault()
  emit('unlink', id)
}
</script>

<style scoped>
.goal-card { height: 100%; }
.goal-head, .goal-foot {
  display: flex;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
}
.goal-head { align-items: flex-start; margin-bottom: 14px; }
.goal-title { flex: 1 1 140px; min-width: 0; overflow-wrap: anywhere; }
.goal-title h3 { margin: 3px 0 4px; color: var(--pt-text); font-size: 17px; font-weight: 700; }
.goal-title p { margin: 0; color: var(--pt-muted); font-size: 13px; }
.goal-type, .section-label {
  color: var(--pt-muted);
  font-size: 12px;
  font-weight: 600;
  text-transform: uppercase;
}
.goal-numbers {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 8px;
  color: var(--pt-muted);
  font-size: 13px;
}
.goal-numbers strong { color: var(--pt-text); font-size: 22px; }
.goal-numbers em { color: var(--pt-primary); font-style: normal; font-weight: 700; }
.goal-progress small, .reminder-text { color: var(--pt-muted); font-size: 12px; }
.goal-activities, .goal-foot { padding-top: 14px; border-top: 1px solid var(--pt-border); }
.goal-activities { margin: 14px 0; }
.section-label { display: block; margin-bottom: 8px; }
.chip-row { display: flex; flex-wrap: wrap; gap: 4px; }
.chip-row :deep(.ant-tag) {
  max-width: 100%;
  margin-inline-end: 0;
  white-space: normal;
  overflow-wrap: anywhere;
}
.muted { color: var(--pt-muted); font-size: 13px; }
.goal-foot { align-items: center; }
</style>
