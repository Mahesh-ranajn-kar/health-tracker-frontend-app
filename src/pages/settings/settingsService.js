import api from '../../services/api.js'

export const settingsService = {
  async getSettings() {
    const { data } = await api.get('/settings')
    return data.data
  },
  async updateSettings(changes) {
    const { data } = await api.patch('/settings', changes)
    return data.data
  }
}
