<template>
  <section>
    <div class="page-heading page-toolbar">
      <div>
        <h2>Weekly Goals</h2>
        <p>Set a weekly target, group the activities that count towards it, and track your progress.</p>
      </div>
      <a-space wrap>
        <UserSelect @change="onUserChange" />
        <a-button type="primary" @click="openGoalModal()"><i class="fa-solid fa-plus button-icon" />New Goal</a-button>
      </a-space>
    </div>

    <a-card :bordered="false" class="week-card">
      <div class="week-bar">
        <div class="week-nav">
          <a-button shape="circle" aria-label="Previous week" @click="changeWeek(-1)"><i class="fa-solid fa-chevron-left" /></a-button>
          <div class="week-title">
            <strong>{{ weekLabel(weekStart) }}</strong>
            <span>{{ formatWeekRange(weekStart) }}</span>
          </div>
          <a-button shape="circle" aria-label="Next week" @click="changeWeek(1)"><i class="fa-solid fa-chevron-right" /></a-button>
          <a-button v-if="!isThisWeek" @click="goToThisWeek">This week</a-button>
        </div>
        <div>
          <a-button v-if="browserPermission === 'default'" @click="requestBrowserPermission">
            <i class="fa-regular fa-bell button-icon" />Enable browser notifications
          </a-button>
          <a-tag v-else-if="browserPermission === 'granted'" color="success">Browser notifications on</a-tag>
          <a-tag v-else-if="browserPermission === 'denied'">Browser notifications blocked</a-tag>
        </div>
      </div>
    </a-card>

    <a-row :gutter="16" class="stats-row">
      <a-col v-for="stat in statCards" :key="stat.label" :xs="24" :sm="8">
        <a-card :bordered="false" class="stat-card">
          <div class="stat-top">
            <div><span>{{ stat.label }}</span><strong>{{ stat.value }}</strong></div>
            <a-avatar :style="{ background: stat.bg, color: stat.color }" :size="48"><i :class="stat.icon" /></a-avatar>
          </div>
        </a-card>
      </a-col>
    </a-row>

    <a-alert v-if="error" type="error" :message="error" show-icon closable class="error-alert" @close="error = ''" />

    <a-spin :spinning="loading">
      <a-card v-if="!goals.length && !loading" :bordered="false" class="empty-card">
        <a-empty description="No goals for this week yet">
          <a-button type="primary" @click="openGoalModal()">Create a goal</a-button>
        </a-empty>
      </a-card>

      <a-row :gutter="[16, 16]" class="goal-activities-row">
        <a-col v-for="goal in goals" :key="goal.id" :xs="24" :xl="12">
          <a-card :bordered="false" class="goal-card">
            <div class="goal-head">
              <div class="goal-title">
                <h3>{{ goal.title }}</h3>
                <p v-if="goal.description">{{ goal.description }}</p>
              </div>
              <a-tag :color="statusMeta(goal.status).color">{{ statusMeta(goal.status).label }}</a-tag>
            </div>

            <div class="goal-progress">
              <div class="goal-numbers">
                <span><strong>{{ goal.currentValue }}</strong> / {{ goal.targetValue }} {{ goal.unit }}</span>
                <em>{{ goal.progressPercent }}%</em>
              </div>
              <a-progress :percent="goal.progressPercent" :stroke-color="statusMeta(goal.status).stroke" :show-info="false" />
              <small>{{ goalHint(goal) }}</small>
            </div>

            <div class="goal-activities">
              <template v-if="goal.metric === 'ACTIVITIES'">
                <span class="section-label"><i class="fa-solid fa-link" /> Grouped activities ({{ goal.activities.length }})</span>
                <div v-if="goal.activities.length" class="chip-row">
                  <a-tag v-for="a in goal.activities" :key="a.id" closable :color="statusColor(a.status)" @close="(e) => onChipClose(e, goal, a)">
                    {{ a.name }} · {{ statusLabel(a.status) }}
                  </a-tag>
                </div>
                <span v-else class="muted">Nothing grouped yet. Edit the goal to add activities.</span>
              </template>
              <template v-else>
                <span class="section-label"><i class="fa-solid fa-circle-check" /> Completed this week ({{ goal.activities.length }})</span>
                <div v-if="goal.activities.length" class="chip-row">
                  <a-tag v-for="a in goal.activities" :key="a.id" color="success">{{ a.name }} · +{{ a.contribution }} {{ goal.unit }}</a-tag>
                </div>
                <span v-else class="muted">Complete an activity this week and it is counted automatically.</span>
              </template>
            </div>

            <div class="goal-foot">
              <span class="reminder-text">
                <i :class="goal.reminderEnabled ? 'fa-regular fa-bell' : 'fa-regular fa-bell-slash'" /> {{ reminderSummary(goal) }}
              </span>
              <a-space>
                <a-tooltip title="Send me a reminder now">
                  <a-button size="small" aria-label="Send reminder now" @click="sendReminderNow(goal)"><i class="fa-regular fa-paper-plane" /></a-button>
                </a-tooltip>
                <a-button size="small" @click="openGoalModal(goal)">Edit</a-button>
                <a-popconfirm title="Delete this goal?" ok-text="Delete" cancel-text="Cancel" @confirm="deleteGoal(goal.id)">
                  <a-button size="small" danger>Delete</a-button>
                </a-popconfirm>
              </a-space>
            </div>
          </a-card>
        </a-col>
      </a-row>
    </a-spin>

    <a-card :bordered="false" title="Goal Reminders" class="reminders-card">
      <template #extra>
        <a-button type="link" :disabled="!unreadReminders" @click="markAllRemindersRead">Mark all read</a-button>
      </template>
      <a-list item-layout="horizontal" :data-source="reminders" :locale="{ emptyText: 'No reminders yet. They appear here at the times you choose.' }">
        <template #renderItem="{ item }">
          <a-list-item>
            <a-list-item-meta :title="item.goalTitle" :description="item.message">
              <template #avatar>
                <a-avatar :style="item.kind === 'COMPLETED' ? { background: '#d1fae5', color: '#059669' } : { background: '#eef2ff', color: '#4f46e5' }">
                  <i :class="item.kind === 'COMPLETED' ? 'fa-solid fa-trophy' : 'fa-regular fa-bell'" />
                </a-avatar>
              </template>
            </a-list-item-meta>
            <template #actions>
              <span class="reminder-time">{{ formatDateTime(item.createdAt) }}</span>
              <a-button v-if="!item.read" size="small" type="link" @click="markReminderRead(item)">Mark read</a-button>
              <a-tag v-else>Read</a-tag>
            </template>
          </a-list-item>
        </template>
      </a-list>
    </a-card>

    <a-modal v-model:open="modalOpen" :title="isEditing ? 'Edit Weekly Goal' : 'New Weekly Goal'" :footer="null" width="680px">
      <a-form layout="vertical" :model="draft" @finish="saveGoal">
        <a-form-item label="Goal title" required>
          <a-input v-model:value="draft.title" :maxlength="120" placeholder="e.g. Run three times this week" />
        </a-form-item>

        <a-form-item label="Description">
          <a-textarea v-model:value="draft.description" :rows="2" :maxlength="500" placeholder="Optional notes about this goal..." />
        </a-form-item>

        <a-row :gutter="14">
          <a-col :xs="24" :sm="12">
            <a-form-item label="Week">
              <a-select v-model:value="draft.weekStart" :options="weekOptions" />
            </a-form-item>
          </a-col>
          <a-col :xs="24" :sm="12">
            <a-form-item label="Measure progress by">
              <a-segmented v-model:value="draft.metric" block :options="METRIC_OPTIONS" />
            </a-form-item>
          </a-col>
          <a-col :xs="24" :sm="12">
            <a-form-item
              label="Weekly target"
              :extra="draft.metric === 'ACTIVITIES' ? 'Set automatically: the number of activities you group below' : `Total ${unitOf(draft.metric)} to reach this week`"
            >
              <a-input-number
                v-if="draft.metric !== 'ACTIVITIES'"
                v-model:value="draft.targetValue"
                :min="1"
                :max="1000000"
                style="width: 100%"
              />
              <a-input-number v-else :value="draft.activityIds.length" disabled style="width: 100%" />
            </a-form-item>
          </a-col>
        </a-row>

        <a-form-item v-if="draft.metric === 'ACTIVITIES'" label="Group activities with this goal">
          <a-select
            v-model:value="draft.activityIds"
            mode="multiple"
            :options="activityOptions"
            option-filter-prop="label"
            :max-tag-text-length="24"
            placeholder="Select the to-do activities that count towards this goal"
            style="width: 100%"
          />
          <div class="picker-meta">
            <span>Only activities with status To do that start in the selected week can be added.</span>
            <router-link to="/manage-activities">Log a new activity</router-link>
          </div>
          <div v-if="draft.activityIds.length" class="draft-preview">
            <div class="goal-numbers">
              <span><strong>{{ draftValue }}</strong> of {{ draft.activityIds.length }} selected activities completed</span>
              <em>{{ draftPercent }}%</em>
            </div>
            <a-progress :percent="draftPercent" :stroke-color="{ from: '#4f46e5', to: '#8b5cf6' }" :show-info="false" />
          </div>
        </a-form-item>
        <a-alert
          v-else
          class="auto-alert"
          type="info"
          show-icon
          :message="`Progress is calculated automatically from the ${unitOf(draft.metric)} of activities you complete during the selected week.`"
        />

        <a-form-item label="Reminders">
          <a-switch v-model:checked="draft.reminderEnabled" />
          <span class="switch-label">{{ draft.reminderEnabled ? 'Remind me about this goal' : 'No reminders' }}</span>
          <div v-if="draft.reminderEnabled" class="reminder-config">
            <a-checkbox-group v-model:value="draft.reminderDays" :options="DAY_OPTIONS" />
            <div class="reminder-row">
              <span>At</span>
              <a-input v-model:value="draft.reminderTime" type="time" style="width: 130px" />
              <a-checkbox v-model:checked="draft.reminderEmail">Also email me</a-checkbox>
            </div>
          </div>
        </a-form-item>

        <div class="modal-actions">
          <a-button @click="modalOpen = false">Cancel</a-button>
          <a-button type="primary" html-type="submit" :loading="saving">Save Goal</a-button>
        </div>
      </a-form>
    </a-modal>
  </section>
</template>

<script setup>
import { computed, onMounted, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useGoalsStore } from './goals.store.js'
import { formatDateTime } from '../../utils/utils.js'
import UserSelect from '../../components/common/UserSelect.vue'
import { statusColor, statusLabel } from '../activities/activityStatus.js'
import {
  DAY_OPTIONS,
  METRIC_OPTIONS,
  activityInWeek,
  addDays,
  formatWeekRange,
  goalHint,
  progressPercent,
  reminderSummary,
  statusMeta,
  unitOf,
  weekLabel,
  weekStartOf
} from './goalUtils.js'
import "./styles.css"

const store = useGoalsStore()
const { weekStart, goals, myActivities, reminders, loading, saving, error, modalOpen, isEditing, draft, browserPermission, unreadReminders, isThisWeek, stats } = storeToRefs(store)
const {
  fetchGoals,
  fetchReminders,
  changeWeek,
  goToThisWeek,
  openGoalModal,
  saveGoal,
  deleteGoal,
  removeActivityFromGoal,
  markReminderRead,
  markAllRemindersRead,
  sendReminderNow,
  requestBrowserPermission
} = store

const statCards = computed(() => [
  { label: 'Goals this week', value: stats.value.total, icon: 'fa-solid fa-bullseye', bg: '#eef2ff', color: '#4f46e5' },
  { label: 'Completed', value: `${stats.value.completed} / ${stats.value.total}`, icon: 'fa-solid fa-trophy', bg: '#ecfdf5', color: '#059669' },
  { label: 'Average progress', value: `${stats.value.average}%`, icon: 'fa-solid fa-chart-pie', bg: '#f5f3ff', color: '#7c3aed' }
])

// Weeks offered in the form: around the viewed week, this/next week, and the goal's own week.
const weekOptions = computed(() => {
  const weeks = new Set([
    addDays(weekStart.value, -7),
    weekStart.value,
    addDays(weekStart.value, 7),
    weekStartOf(),
    addDays(weekStartOf(), 7),
    draft.value.weekStart
  ])
  return [...weeks]
    .filter(Boolean)
    .sort()
    .map((w) => ({ value: w, label: `${weekLabel(w)} · ${formatWeekRange(w)}` }))
})

// Offered: activities that are still To do and start in the goal's week. Activities already
// in the goal always stay listed (they may since have moved on to In progress or Completed).
const activityOptions = computed(() =>
  myActivities.value
    .filter((a) => draft.value.activityIds.includes(a.id) || (a.status === 'TODO' && activityInWeek(a, draft.value.weekStart)))
    .map((a) => ({
      value: a.id,
      label: `${a.name} · ${formatDateTime(new Date(a.started))}${a.status === 'TODO' ? '' : ` · ${statusLabel(a.status)}`}`
    }))
)

// Preview for the form: how many of the selected activities are already completed.
const draftValue = computed(
  () => myActivities.value.filter((a) => draft.value.activityIds.includes(a.id) && a.status === 'COMPLETED').length
)
const draftPercent = computed(() => progressPercent(draftValue.value, draft.value.activityIds.length))

// Minutes / calories goals are calculated from completed activities, so nothing is grouped.
watch(
  () => draft.value.metric,
  (metric) => {
    if (metric !== 'ACTIVITIES') draft.value.activityIds = []
  }
)

function onUserChange() {
  fetchGoals()
}

// Stop the tag from closing on its own; the list re-renders once the server confirms.
function onChipClose(event, goal, activity) {
  event.preventDefault()
  removeActivityFromGoal(goal, activity.id)
}

onMounted(() => {
  fetchGoals()
  fetchReminders()
})
</script>

