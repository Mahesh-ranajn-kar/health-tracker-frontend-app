import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import api from '../services/api'

const readUser = () => {
  try {
    return JSON.parse(localStorage.getItem('user') || '{}')
  } catch {
    return {}
  }
}

/** True when the stored user object has the Admin role. */
export const isAdminUser = (user) => String(user?.role?.name || user?.roleName || user?.role || '').toLowerCase() === 'admin'

/**
 * "Whose data am I looking at?" - shared by Goals, Manage Activities, Activity Feed and the
 * dashboard. Everyone starts on their own data; only admins can pick someone else
 * (the backend enforces this too).
 */
export const useViewUserStore = defineStore('viewUser', () => {
  const users = ref([])
  const selectedUserId = ref(null)
  const ownerId = ref(null) // the signed-in user this selection belongs to

  const isAdmin = computed(() => {
    void ownerId.value // re-evaluate after a different user signs in
    return isAdminUser(readUser())
  })

  /** Resets the selection when a different user has signed in since last time. */
  function init() {
    const user = readUser()
    if (ownerId.value !== user.id) {
      ownerId.value = user.id
      selectedUserId.value = user.id ?? null
      users.value = []
    }
  }

  /** Loads the people to choose from: everyone for admins, just yourself otherwise. */
  async function loadUsers() {
    init()
    const user = readUser()
    const self = { id: user.id, name: user.name || 'Me', email: user.email }
    if (!isAdminUser(user)) {
      users.value = [self]
      return
    }
    try {
      const response = await api.get('/users', { silent: true })
      users.value = Array.isArray(response.data) && response.data.length ? response.data : [self]
    } catch {
      users.value = [self]
    }
  }

  function select(id) {
    selectedUserId.value = id
  }

  return { users, selectedUserId, ownerId, isAdmin, init, loadUsers, select }
})
