import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { message, notification } from 'ant-design-vue'
import { goalService } from './goalService.js'
import { activityService } from '../activities/activityService.js'
import { useViewUserStore } from '../../stores/viewUser.js'
import { addDays, weekStartOf, browserTimeZone } from './goalUtils.js'

const POLL_INTERVAL_MS = 60000

const currentUser = () => {
  try {
    return JSON.parse(localStorage.getItem('user') || '{}')
  } catch {
    return {}
  }
}

// Whose goals are on screen: the user picked in the dropdown (admins), otherwise yourself.
const viewedUserId = () => {
  const viewUser = useViewUserStore()
  viewUser.init()
  return viewUser.selectedUserId
}

const emptyDraft = (weekStart) => ({
  id: null,
  title: '',
  description: '',
  metric: 'ACTIVITIES',
  targetValue: 3,
  weekStart,
  activityIds: [],
  reminderEnabled: false,
  reminderEmail: false,
  reminderDays: ['MON', 'WED', 'FRI'],
  reminderTime: '18:00'
})

export const useGoalsStore = defineStore('goals', () => {
  // The week shown on the Goals page (ISO date of its Monday).
  const weekStart = ref(weekStartOf())
  const allWeeks = ref(false)
  let goalsRequest = 0
  const goals = ref([])
  const myActivities = ref([])
  const reminders = ref([])

  const loading = ref(false)
  const saving = ref(false)
  const error = ref('')
  const remindersAllowed = ref(false)
  let eligibilityRequest = 0

  async function fetchReminderEligibility() {
    const request = ++eligibilityRequest
    const owner = viewedUserId()
    remindersAllowed.value = false
    try {
      const res = await goalService.getReminderEligibility(owner)
      if (request === eligibilityRequest && owner === viewedUserId()) {
        remindersAllowed.value = res?.success && res.data === true
      }
    } catch {
      // Fail closed until the owner's preferences can be loaded.
    }
  }

  const modalOpen = ref(false)
  const isEditing = ref(false)
  const draft = ref(emptyDraft(weekStart.value))
  const onlyThisWeek = ref(true)

  const browserPermission = ref(typeof Notification === 'undefined' ? 'unsupported' : Notification.permission)

  const unreadReminders = computed(() => reminders.value.filter((r) => !r.read).length)
  const isThisWeek = computed(() => weekStart.value === weekStartOf())

  const stats = computed(() => {
    const total = goals.value.length
    const completed = goals.value.filter((g) => g.status === 'COMPLETED').length
    const average = total ? Math.round(goals.value.reduce((sum, g) => sum + g.progressPercent, 0) / total) : 0
    return { total, completed, average }
  })

  // ---------------------------------------------------------------- goals

  async function fetchGoals() {
    const request = ++goalsRequest
    const owner = viewedUserId()
    const week = allWeeks.value ? undefined : weekStart.value
    loading.value = true
    error.value = ''
    goals.value = []
    try {
      await fetchReminderEligibility()
      const res = await goalService.getGoals(week, owner)
      if (request === goalsRequest && owner === viewedUserId() && res?.success) {
        goals.value = res.data
      }
    } catch (err) {
      if (request === goalsRequest) error.value = err.response?.data?.message || 'Failed to load goals'
    } finally {
      if (request === goalsRequest) loading.value = false
    }
  }

  // Activities of the viewed user; the goal form offers the ones that can be grouped.
  async function fetchMyActivities() {
    try {
      const res = await activityService.getActivities(viewedUserId())
      if (res?.success) {
        myActivities.value = (res.data).sort((a, b) => new Date(b.started) - new Date(a.started))
      }
    } catch {
      myActivities.value = []
    }
  }

  async function changeWeek(offset) {
    allWeeks.value = false
    weekStart.value = addDays(weekStart.value, offset * 7)
    await fetchGoals()
  }

  async function goToThisWeek() {
    allWeeks.value = false
    weekStart.value = weekStartOf()
    await fetchGoals()
  }

  async function showAllWeeks() {
    allWeeks.value = true
    await fetchGoals()
  }

  async function openGoalModal(goal = null) {
    isEditing.value = !!goal
    onlyThisWeek.value = true
    draft.value = goal
      ? {
        id: goal.id,
        title: goal.title,
        description: goal.description,
        metric: goal.metric,
        targetValue: goal.targetValue,
        weekStart: goal.weekStart,
        activityIds: [...goal.activityIds],
        reminderEnabled: goal.reminderEnabled,
        reminderEmail: goal.reminderEmail,
        reminderDays: [...goal.reminderDays],
        reminderTime: goal.reminderTime
      }
      : emptyDraft(allWeeks.value ? weekStartOf() : weekStart.value)
    modalOpen.value = true
    await Promise.all([fetchMyActivities(), fetchReminderEligibility()])
    if (!remindersAllowed.value) {
      draft.value.reminderEnabled = false
      draft.value.reminderEmail = false
    }
  }

  async function saveGoal() {
    const g = draft.value
    if (!g.title?.trim()) return message.error('Please enter a goal title')
    const groupsActivities = g.metric === 'ACTIVITIES'
    if (groupsActivities && !g.activityIds.length) return message.error('Select at least one activity for this goal')
    if (!groupsActivities && !(Number(g.targetValue) >= 1)) return message.error('Target must be at least 1')
    if (g.reminderEnabled && !remindersAllowed.value) return message.error("Enable email notifications in Settings before enabling goal reminders")
    if (g.reminderEnabled && !g.reminderDays.length) return message.error('Pick at least one reminder day')

    const payload = {
      title: g.title.trim(),
      description: (g.description || '').trim(),
      metric: g.metric,
      // An ACTIVITIES goal's target is simply the number of grouped activities.
      targetValue: groupsActivities ? g.activityIds.length : Math.round(Number(g.targetValue)),
      weekStart: g.weekStart,
      // MINUTES / CALORIES goals are calculated from completed activities, nothing is grouped.
      activityIds: groupsActivities ? g.activityIds : [],
      reminderEnabled: g.reminderEnabled,
      reminderEmail: g.reminderEnabled && g.reminderEmail,
      reminderDays: g.reminderDays,
      reminderTime: g.reminderTime || '18:00',
      timezone: browserTimeZone()
    }

    saving.value = true
    try {
      const res = isEditing.value ? await goalService.updateGoal(g.id, payload, viewedUserId()) : await goalService.createGoal(payload, viewedUserId())
      if (res?.success) {
        const saved = res.data
        modalOpen.value = false
        message.success(isEditing.value ? 'Goal updated successfully' : 'Goal created successfully')
        // Jump to the week the goal lives in so it is visible straight away.
        if (!allWeeks.value) weekStart.value = saved.weekStart
        await fetchGoals()
      }
    } catch (err) {
      error.value = err.response?.data?.message || err.message || 'Could not save goal'
      message.error(error.value)
    } finally {
      saving.value = false
    }
  }

  async function deleteGoal(id) {
    try {
      await goalService.deleteGoal(id, viewedUserId())
      goals.value = goals.value.filter((g) => g.id !== id)
      message.success('Goal deleted successfully')
    } catch (err) {
      error.value = err.response?.data?.message || 'Failed to delete goal'
    }
  }

  async function removeActivityFromGoal(goal, activityId) {
    try {
      const res = await goalService.unlinkActivity(goal.id, activityId, viewedUserId())
      if (res?.success) {
        const updated = res.data
        goals.value = goals.value.map((g) => (g.id === updated.id ? updated : g))
      }
    } catch (err) {
      error.value = err.response?.data?.message || 'Could not remove activity'
    }
  }

  // ------------------------------------------------------------ reminders

  const seenKey = () => `pulsetrack_last_goal_reminder_${currentUser().id ?? 'anon'}`

  function showBrowserNotification(title, body, id) {
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return
    try {
      new Notification(title, { body, tag: `pulsetrack-goal-${id}` })
    } catch {
      /* some browsers only allow notifications from a service worker */
    }
  }

  function announce(reminder) {
    const done = reminder.kind === 'COMPLETED'
    const title = done ? 'Goal achieved' : 'Goal reminder'
      ; (done ? notification.success : notification.info)({
        message: title,
        description: reminder.message,
        duration: 10,
        placement: 'topRight'
      })
    showBrowserNotification(title, reminder.message, reminder.id)
  }

  async function fetchReminders() {
    try {
      const res = await goalService.getReminders()
      if (res?.success) {
        reminders.value = res.data
      }
    } catch {
      /* the global interceptor already reports the error */
    }
  }

  // Loads reminders quietly and pops a toast (plus a browser notification, if allowed)
  // for any unread reminder that has not been announced on this device yet.
  async function pollReminders() {
    if (!localStorage.getItem('token')) return
    try {
      const res = await goalService.getReminders({ silent: true })
      if (res?.success) {
        const list = res.data
        reminders.value = list
        const lastSeen = Number(localStorage.getItem(seenKey()) || 0)
        const fresh = list.filter((r) => !r.read && r.id > lastSeen).sort((a, b) => a.id - b.id)
        if (!fresh.length) return
        localStorage.setItem(seenKey(), String(fresh[fresh.length - 1].id))
        fresh.slice(-3).forEach(announce)
      }
    } catch {
      /* offline or backend restarting: try again on the next tick */
    }
  }

  let pollTimer = null

  function startReminderPolling() {
    if (pollTimer) return
    pollReminders()
    pollTimer = setInterval(pollReminders, POLL_INTERVAL_MS)
  }

  function stopReminderPolling() {
    clearInterval(pollTimer)
    pollTimer = null
  }

  async function markReminderRead(reminder) {
    if (reminder.read) return
    try {
      await goalService.markReminderRead(reminder.id)
      reminder.read = true
    } catch {
      /* reported by the interceptor */
    }
  }

  async function markAllRemindersRead() {
    try {
      await goalService.markAllRemindersRead()
      reminders.value.forEach((r) => (r.read = true))
    } catch {
      /* reported by the interceptor */
    }
  }

  async function sendReminderNow(goal) {
    if (!remindersAllowed.value) return message.error("Enable email notifications in Settings before sending goal reminders")
    try {
      await goalService.sendReminderNow(goal.id, viewedUserId())
      message.success('Reminder sent - check the bell icon')
      await pollReminders()
    } catch {
      message.error("Could not send reminder. Check the email preference in Settings.")
    }
  }

  async function requestBrowserPermission() {
    if (typeof Notification === 'undefined') return
    browserPermission.value = await Notification.requestPermission()
    if (browserPermission.value === 'granted') message.success('Browser notifications enabled')
  }

  return {
    weekStart,
    allWeeks,
    goals,
    myActivities,
    reminders,
    loading,
    saving,
    error,
    remindersAllowed,
    modalOpen,
    isEditing,
    draft,
    onlyThisWeek,
    browserPermission,
    unreadReminders,
    isThisWeek,
    stats,
    fetchGoals,
    fetchMyActivities,
    changeWeek,
    goToThisWeek,
    showAllWeeks,
    openGoalModal,
    saveGoal,
    deleteGoal,
    removeActivityFromGoal,
    fetchReminders,
    pollReminders,
    startReminderPolling,
    stopReminderPolling,
    markReminderRead,
    markAllRemindersRead,
    sendReminderNow,
    requestBrowserPermission
  }
})
