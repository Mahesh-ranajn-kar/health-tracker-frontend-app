import api from '../../services/api'

// `userId` selects whose goals to work with. Admins can pass any user; for everyone else the
// backend only accepts their own id.
const scope = (userId, extra = {}) => ({ params: { ...(userId ? { userId } : {}), ...extra } })

export const goalService = {
  async getGoals(week, userId) {
    const response = await api.get('/goals', scope(userId, week ? { week } : {}))
    return response.data
  },

  async getReminderEligibility(userId) {
    const response = await api.get("/goals/reminder-eligibility", scope(userId))
    return response.data
  },

  async getSummary(week, userId) {
    const response = await api.get('/goals/summary', scope(userId, week ? { week } : {}))
    return response.data
  },

  async createGoal(goal, userId) {
    const response = await api.post('/goals', goal, scope(userId))
    return response.data
  },

  async updateGoal(id, goal, userId) {
    const response = await api.patch(`/goals/${id}`, goal, scope(userId))
    return response.data
  },

  async deleteGoal(id, userId) {
    const response = await api.delete(`/goals/${id}`, scope(userId))
    return response.data
  },

  async linkActivity(goalId, activityId, userId) {
    const response = await api.post(`/goals/${goalId}/activities/${activityId}`, null, scope(userId))
    return response.data
  },

  async unlinkActivity(goalId, activityId, userId) {
    const response = await api.delete(`/goals/${goalId}/activities/${activityId}`, scope(userId))
    return response.data
  },

  // Reminders always belong to the signed-in user (the bell).
  // `silent` suppresses the global error toast (used by background polling).
  async getReminders({ unread = false, silent = false } = {}) {
    const response = await api.get('/goals/reminders', { params: unread ? { unread: true } : undefined, silent })
    return response.data
  },

  async markReminderRead(id) {
    const response = await api.put(`/goals/reminders/${id}/read`)
    return response.data
  },

  async markAllRemindersRead() {
    const response = await api.put('/goals/reminders/read-all')
    return response.data
  },

  async sendReminderNow(goalId, userId) {
    const response = await api.post(`/goals/${goalId}/remind`, null, scope(userId))
    return response.data
  }
}
