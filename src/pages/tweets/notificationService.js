import api from '../../services/api.js'

export const notificationService = {
  async list() {
    const { data } = await api.get('/notifications')
    return data.data
  },

  async markRead(id) {
    await api.put(`/notifications/${id}/read`)
  },

  async markAllRead() {
    await api.put('/notifications/read-all')
  }
}
