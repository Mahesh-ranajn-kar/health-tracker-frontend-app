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
  const usersLoading = ref(false)
  const usersError = ref(false)
  let usersRequest = 0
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
      usersLoading.value = false
      usersError.value = false
    }
  }

  /** Loads the people to choose from: everyone for admins, just yourself otherwise. */
  async function loadUsers() {
    init()
    const user = readUser()
    const request = ++usersRequest
    const self = { id: user.id, name: user.name || 'Me' }
    usersError.value = false
    if (!isAdminUser(user)) {
      users.value = [self]
      usersLoading.value = false
      return
    }

    usersLoading.value = true
    const isCurrent = () => request === usersRequest && ownerId.value === user.id
    try {
      const { data: response } = await api.get('/users/directory', { silent: true })
      if (!response?.success || !Array.isArray(response.data)) throw new Error('Invalid user list')
      if (isCurrent()) {
        users.value = response.data
        if (!users.value.some(account => account.id === selectedUserId.value)) selectedUserId.value = user.id
      }
    } catch {
      if (isCurrent()) {
        users.value = [self]
        usersError.value = true
      }
    } finally {
      if (isCurrent()) usersLoading.value = false
    }
  }

  function select(id) {
    selectedUserId.value = id
  }

  return { users, usersLoading, usersError, selectedUserId, ownerId, isAdmin, init, loadUsers, select }
})
