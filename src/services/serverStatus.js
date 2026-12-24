import { ref } from 'vue'

export const serverUnavailable = ref(false)

export function reportServerUnavailable() {
  serverUnavailable.value = true
}

export function markServerReachable() {
  serverUnavailable.value = false
}