import api from "../../services/api"

export const activityService = {
  async getActivitiType() {
    const response = await api.get('/activities/types')
    return response.data
  },

  // Admins can pass a userId to load another user's activities; everyone else gets their own.
  async getActivities(userId) {
    const response = await api.get('/activities', { params: userId ? { userId } : undefined })
    return response.data
  },

  async createActivity(activity) {
    const response = await api.post('/activities', activity)
    return response.data
  },

  async updateActivity(activity) {
    const response = await api.patch(`/activities/${activity.id}`, activity)
    return response.data
  },

  // Changes only the status; the backend updates the start / end date and writes the log entry.
  async updateStatus(activityId, status) {
    const response = await api.patch(`/activities/${activityId}/status`, { status })
    return response.data
  },

  async deleteActivity(activityId) {
    const response = await api.delete(`/activities/${activityId}`)
    return response.data
  },

  async getActivityLogs({ userId, limit = 50 } = {}) {
    const response = await api.get('/activity-logs', { params: { ...(userId ? { userId } : {}), limit } })
    return response.data
  }
}
