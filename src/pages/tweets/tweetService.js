import api from '../../services/api.js'

export const tweetService = {
  async get(id) {
    const { data } = await api.get(`/tweets/${id}`)
    return data.data
  },

  async list(beforeId) {
    const { data } = await api.get('/tweets', { params: { beforeId } })
    return data.data
  },

  async publish(content) {
    const { data } = await api.post('/tweets', { content })
    return data.data
  },

  async setLike(id, liked) {
    const url = `/tweets/${id}/like`
    const { data } = liked ? await api.post(url) : await api.delete(url)
    return data.data
  },

  async listComments(id, afterId) {
    const { data } = await api.get(`/tweets/${id}/comments`, { params: { afterId } })
    return data.data
  },

  async addComment(id, content) {
    const { data } = await api.post(`/tweets/${id}/comments`, { content })
    return data.data
  },

  async remove(id) {
    await api.delete(`/tweets/${id}`)
  }
}
