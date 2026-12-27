<template>
  <section>
    <div class="page-heading page-toolbar">
      <div>
        <h2>Weekly Goals</h2>
        <p>Set a weekly target, group the activities that count towards it, and track your progress.</p>
      </div>
      <a-space wrap>
        <UserSelect v-if="isAdmin" @change="onUserChange" />
        <a-button type="primary" @click="openGoalModal()"><i class="fa-solid fa-plus button-icon" />New Goal</a-button>
      </a-space>
    </div>

    <a-card :bordered="false" class="week-card">
      <div class="week-bar">
        <div class="week-nav">
          <a-button shape="circle" aria-label="Previous week" :disabled="allWeeks" @click="changeWeek(-1)"><i class="fa-solid fa-chevron-left" /></a-button>
          <div class="week-title">
            <strong>{{ allWeeks ? 'All weeks' : weekLabel(weekStart) }}</strong>
            <span>{{ allWeeks ? 'Past, current and upcoming goals' : formatWeekRange(weekStart) }}</span>
          </div>
          <a-button shape="circle" aria-label="Next week" :disabled="allWeeks" @click="changeWeek(1)"><i class="fa-solid fa-chevron-right" /></a-button>
          <a-button :type="!allWeeks && isThisWeek ? 'primary' : 'default'" @click="goToThisWeek">This week</a-button>
          <a-button :type="allWeeks ? 'primary' : 'default'" @click="showAllWeeks">All weeks</a-button>
        </div>
        <!-- <div>
          <a-button v-if="browserPermission === 'default'" @click="requestBrowserPermission">
            <i class="fa-regular fa-bell button-icon" />Enable browser notifications
          </a-button>
          <a-tag v-else-if="browserPermission === 'granted'" color="success">Browser notifications on</a-tag>
          <a-tag v-else-if="browserPermission === 'denied'">Browser notifications blocked</a-tag>
        </div> -->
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
        <a-empty :description="allWeeks ? 'No goals yet' : 'No goals for this week yet'">
          <a-button type="primary" @click="openGoalModal()">Create a goal</a-button>
        </a-empty>
      </a-card>

      <a-row :gutter="[16, 16]" class="goal-activities-row">
        <a-col v-for="goal in goals" :key="goal.id" :xs="24" :xl="12">
          <GoalCard :goal="goal" :show-week="allWeeks" editable @unlink="removeActivityFromGoal(goal, $event)">
            <template #actions>
              <a-space>
                <a-tooltip :title="remindersAllowed ? 'Send me a reminder now' : 'Email notifications must be enabled in Settings'">
                  <a-button size="small" aria-label="Send reminder now" :disabled="!remindersAllowed" @click="sendReminderNow(goal)"><i class="fa-regular fa-paper-plane" /></a-button>
                </a-tooltip>
                <a-button size="small" @click="openGoalModal(goal)">Edit</a-button>
                <a-popconfirm title="Delete this goal?" ok-text="Delete" cancel-text="Cancel" @confirm="deleteGoal(goal.id)">
                  <a-button size="small" danger>Delete</a-button>
                </a-popconfirm>
              </a-space>
            </template>
          </GoalCard>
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
            <div class="draft-numbers">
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
          <a-switch aria-label="Remind me about this goal in the app and by email" v-model:checked="draft.reminderEnabled" :disabled="!remindersAllowed" />
          <span class="switch-label">Remind me about this goal in the app and by email</span>
          <p v-if="!remindersAllowed" class="switch-label"><template v-if="viewingOwnGoals">Enable Email Notifications in <router-link to="/settings">Settings</router-link> first.</template><template v-else>The selected user must enable Email Notifications in their own Settings first.</template></p>
          <div v-if="remindersAllowed && draft.reminderEnabled" class="reminder-config">
            <a-checkbox-group v-model:value="draft.reminderDays" :options="DAY_OPTIONS" />
            <div class="reminder-row">
              <span>At</span>
              <a-input v-model:value="draft.reminderTime" type="time" style="width: 130px" />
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
import { useViewUserStore } from '../../stores/viewUser.js'
import { formatDateTime } from '../../utils/utils.js'
import UserSelect from '../../components/common/UserSelect.vue'
import GoalCard from '../../components/goals/GoalCard.vue'
import { statusLabel } from '../activities/activityStatus.js'
import {
  DAY_OPTIONS,
  METRIC_OPTIONS,
  activityInWeek,
  addDays,
  formatWeekRange,
  progressPercent,
  unitOf,
  weekLabel,
  weekStartOf
} from './goalUtils.js'
import "./styles.css"

const store = useGoalsStore()
const viewUser = useViewUserStore()
viewUser.init()
const { isAdmin } = storeToRefs(viewUser)

const viewingOwnGoals = computed(() => viewUser.selectedUserId === viewUser.ownerId)
const { weekStart, allWeeks, goals, myActivities, reminders, loading, saving, error, remindersAllowed, modalOpen, isEditing, draft, unreadReminders, isThisWeek, stats } = storeToRefs(store)
const {
  fetchGoals,
  fetchReminders,
  changeWeek,
  goToThisWeek,
  showAllWeeks,
  openGoalModal,
  saveGoal,
  deleteGoal,
  removeActivityFromGoal,
  markReminderRead,
  markAllRemindersRead,
  sendReminderNow
} = store

// Also sync when opening a different goal with the same switch value.
watch(
  [draft, () => draft.value.reminderEnabled],
  ([goal, enabled]) => { goal.reminderEmail = enabled },
  { immediate: true, flush: 'sync' }
)

const statCards = computed(() => [
  { label: allWeeks.value ? 'All goals' : isThisWeek.value ? 'Goals this week' : 'Goals in selected week', value: stats.value.total, icon: 'fa-solid fa-bullseye', bg: '#eef2ff', color: '#4f46e5' },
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
  modalOpen.value = false
  fetchGoals()
}

onMounted(() => {
  fetchGoals()
  fetchReminders()
})
</script>

