import { reactive, readonly } from 'vue'

const state = reactive({ active: false, deadline: 0, token: null })
export const sessionExpiry = readonly(state)

// Ignore responses from an earlier login and never restart an active countdown.
export function reportUnauthorized(requestToken) {
  if (!requestToken || requestToken !== localStorage.getItem('token') || state.active) return
  state.token = requestToken
  state.deadline = Date.now() + 10_000
  state.active = true
}

export function resetSessionExpiry() {
  state.active = false
  state.deadline = 0
  state.token = null
}

export function clearSessionStorage() {
  for (const key of ['authenticated', 'token', 'user']) localStorage.removeItem(key)
  resetSessionExpiry()
}
