
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { activityService } from './activityService.js'
import { message } from 'ant-design-vue'
import { formatDateTime, toDateTimeLocal } from '../../utils/utils.js'
import { useViewUserStore } from '../../stores/viewUser.js'

export const useActivitiesStore = defineStore('activities', () => {
    const activities = ref([])
    const loading = ref(false)
    const error = ref('')

    const activityTypes = ref([])
    const activityTypesWithAll = ref([])
    const crudSearch = ref('')
    const crudCategory = ref('all')
    const activityModalOpen = ref(false)
    const isEditing = ref(false)
    const activityDraft = ref({})
    const statusUpdating = ref({}) // activity id -> true while its status request is running

    const filteredCrud = computed(() =>
        activities.value.filter(activity => {
            const categoryId = activity.activityTypeId ?? activity.activityType?.id
            const categoryName = typeof activity.activityType === 'string' ? activity.activityType : activity.activityType?.name
            const matchesCategory = crudCategory.value === 'all' || String(categoryId ?? categoryName) === String(crudCategory.value)
            const query = crudSearch.value.toLowerCase()
            const matchesSearch = String(activity.name ?? '').toLowerCase().includes(query) ||
                String(activity.userName ?? activity.user ?? '').toLowerCase().includes(query)
            return matchesCategory && matchesSearch
        })
    )

    // Adds the display fields the table needs.
    function toRow(activity) {
        return {
            ...activity,
            activityType: activity.activityType.name,
            activityTypeId: activity.activityType.id,
            startedStr: formatDateTime(new Date(activity.started)),
            endedStr: activity.ended ? formatDateTime(new Date(activity.ended)) : '-'
        }
    }

    async function fetchActivities() {
        const viewUser = useViewUserStore()
        viewUser.init()
        loading.value = true
        error.value = ''

        try {
            const res = await activityService.getActivities(viewUser.selectedUserId)
            if(res?.success) {
                activities.value = res.data.map(toRow)
            }
        } catch (err) {
            error.value =
                err.response?.data?.message ||
                'Failed to load activities'
        } finally {
            loading.value = false
        }
    }

    // Quick status change from the table (no form): the backend sets start/end dates and logs it.
    async function changeStatus(activity, status) {
        if (status === activity.status) return
        statusUpdating.value = { ...statusUpdating.value, [activity.id]: true }
        try {
            const res = await activityService.updateStatus(activity.id, status)
            if(res?.success) {
                const updated = res.data
                activities.value = activities.value.map(a => (a.id === updated.id ? toRow(updated) : a))
                message.success(`Moved to ${status.replace('_', ' ').toLowerCase()}`)
            }

        } catch (err) {
            message.error(err.response?.data?.message || 'Could not change the status')
        } finally {
            statusUpdating.value = { ...statusUpdating.value, [activity.id]: false }
        }
    }

    async function fetchActivityTypes() {
        try {
            const res = await activityService.getActivitiType()
            if(res?.success) {
                activityTypes.value = [...res.data]
                activityTypesWithAll.value = [{ id: "all", name: "All" }, ...res.data]
            }
        } catch (err) {
            error.value =
                err.response?.data?.message ||
                'Failed to load activity types'
        }
    }

    function openActivityModal(act = null) {
        if (act) {
            const actCopy = JSON.parse(JSON.stringify(act));
            actCopy.started = toDateTimeLocal(new Date(actCopy.started));
            actCopy.activityType = actCopy.activityTypeId; // Ensure activityType is set to the ID for the select input
            activityDraft.value = actCopy;
            isEditing.value = true;
        } else {
            isEditing.value = false
            activityDraft.value = {
                id: null,
                name: '',
                description: '',
                duration: '',
                calories: '',
                userId: '',
                activityType: '',
                started: '',
                status: 'TODO'
            }
        }
        activityModalOpen.value = true
    }

    async function saveActivity() {
        const a = { ...activityDraft.value }
        try {
            const activityType = activityTypes.value.find(type => String(type.id) === String(a.activityType?.id ?? a.activityType))
            if (!activityType) throw new Error('Please select a valid activity type')
            const viewUser = useViewUserStore()
            const user = JSON.parse(localStorage.getItem('user') || '{}')
            const payload = {
                ...a,
                id: a.id || 0,
                userId: isEditing.value ? (a.userId || user.id) : (viewUser.selectedUserId || user.id),
                activityType,
                started: new Date(a.started).toISOString()
            }
            delete payload.activityTypeId
            delete payload.startedStr
            delete payload.endedStr
            if (isEditing.value) await activityService.updateActivity(payload)
            else await activityService.createActivity(payload)
            activityModalOpen.value = false
            await fetchActivities()
            message.success(isEditing.value ? 'Activity updated successfully' : 'Activity created successfully')
        } catch (err) {
            error.value = err.response?.data?.message || err.message || 'Could not save activity'
            message.error(error.value)
        }
    }

    async function deleteActivity(id) {
        try {
            await activityService.deleteActivity(id)
            activities.value = activities.value.filter(x => x.id !== id)
            message.success('Activity deleted successfully')
        } catch (err) {
            message.error(err.response?.data?.message || 'Failed to delete activity')
        }
    }


    return {
        activities,
        loading,
        error,
        activityTypes,
        activityTypesWithAll,
        crudSearch,
        crudCategory,
        activityModalOpen,
        activityDraft,
        statusUpdating,
        filteredCrud,
        fetchActivities,
        fetchActivityTypes,
        changeStatus,
        openActivityModal,
        saveActivity,
        deleteActivity,
    }
})

