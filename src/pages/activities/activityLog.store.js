import { defineStore } from 'pinia'
import { ref } from 'vue'
import { activityService } from './activityService.js'
import { useViewUserStore } from '../../stores/viewUser.js'

// The activity log shown in the Activity Feed and on the dashboard (for the selected user).
export const useActivityLogStore = defineStore('activityLog', () => {
  const logs = ref([])
  const loading = ref(false)
  const error = ref('')

  async function fetchLogs(limit = 50) {
    const viewUser = useViewUserStore()
    viewUser.init()
    loading.value = true
    error.value = ''
    try {
      const res = await activityService.getActivityLogs({ userId: viewUser.selectedUserId, limit })
      if(res?.success) {
        logs.value = res.data
      }
    } catch (err) {
      error.value = err.response?.data?.message || 'Failed to load the activity log'
    } finally {
      loading.value = false
    }
  }

  return { logs, loading, error, fetchLogs }
})
