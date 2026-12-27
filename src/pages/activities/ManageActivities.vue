<template>
  <section>
    <div class="page-heading page-toolbar">
      <div>
        <h2>Activity Management</h2>
        <p>
          Create, update and track the status of activities for the selected user.
        </p>
      </div>
      <a-space wrap>
        <UserSelect v-if="isAdmin" @change="fetchActivities" />
        <a-button type="primary" @click="openActivityModal()"><i class="fa-solid fa-plus button-icon" />Create New
          Activity</a-button>
      </a-space>
    </div>

    <a-card :bordered="false" class="filter-card">
      <a-row :gutter="[12, 12]">
        <a-col :xs="24" :sm="24" :md="10">
          <a-input v-model:value="crudSearch" allow-clear placeholder="Search logs by title">
            <template #prefix><i class="fa-solid fa-magnifying-glass" /></template>
          </a-input>
        </a-col>
      
        <a-col :xs="24" :sm="12" :md="7">
          <a-select v-model:value="crudCategory" aria-label="Filter by activity type" style="width: 100%">
            <a-select-option
              v-for="type in activityTypesWithAll" :key="type.id" :value="type.id">
              {{ type.id === 'all' ? 'All activity types' : type.name }}
            </a-select-option>
          </a-select>
        </a-col>
        <a-col :xs="24" :sm="12" :md="7">
          <a-select v-model:value="crudStatus" aria-label="Filter by activity status" style="width: 100%" :options="statusFilterOptions" />
        </a-col>
      </a-row>
    </a-card>

    <a-card :bordered="false">
      <a-alert v-if="error" type="error" :message="error" show-icon class="error-alert" />
      <a-table :columns="columns" :data-source="filteredCrud" :loading="loading" row-key="id" :pagination="{ pageSize: 8 }" :scroll="{ x: 1250 }">
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'category'"><a-tag color="purple">{{ record.activityType }}</a-tag></template>
          <template v-else-if="column.key === 'status'">
            <a-select
              :value="record.status"
              size="small"
              class="status-select"
              :loading="!!statusUpdating[record.id]"
              :disabled="!!statusUpdating[record.id]"
              @change="(value) => changeStatus(record, value)"
            >
              <a-select-option v-for="option in ACTIVITY_STATUS_OPTIONS" :key="option.value" :value="option.value">
                <a-badge :status="option.color" :text="option.label" />
              </a-select-option>
            </a-select>
          </template>
          <template v-else-if="column.key === 'actions'">
            <a-space>

              <!-- Edit -->
              <a-tooltip title="Edit User">
                <a-button size="small" style="color: #fa8c16; border-color: #fa8c16;" @click="openActivityModal(record)">
                  <i class="fa-solid fa-pen-to-square" />
                </a-button>
              </a-tooltip>

              <!-- Delete -->
              <a-popconfirm title="Delete this user?" ok-text="Delete" cancel-text="Cancel" @confirm="deleteActivity(record.id)">
                <a-tooltip title="Delete User">
                  <a-button size="small" danger>
                    <i class="fa-solid fa-trash-can" />
                  </a-button>
                </a-tooltip>
              </a-popconfirm>
            </a-space>
          </template>
        </template>
      </a-table>
    </a-card>

    <a-modal v-model:open="activityModalOpen" :title="activityDraft.id ? 'Edit Activity Log' : 'Create New Activity'"
      :footer="null" width="640px">
      <a-form layout="vertical" :model="activityDraft" @finish="saveActivity">

        <a-form-item label="Activity Name" required>
          <a-input v-model:value="activityDraft.name" placeholder="e.g. Completed team sprint review" />
        </a-form-item>

        <a-form-item label="Description">
          <a-textarea v-model:value="activityDraft.description" :rows="3" placeholder="Enter activity description..." />
        </a-form-item>

        <a-form-item v-if="activityDraft.id" label="Status" extra="Moving to In progress restarts the start date; moving to Completed stamps the end date.">
          <a-select v-model:value="activityDraft.status">
            <a-select-option v-for="option in ACTIVITY_STATUS_OPTIONS" :key="option.value" :value="option.value">{{ option.label }}</a-select-option>
          </a-select>
        </a-form-item>

        <a-row :gutter="14">

          <a-col :xs="24" :sm="12">
            <a-form-item label="Duration" required>
              <a-input
                v-model:value="activityDraft.duration" placeholder="e.g. 30 mins" />
            </a-form-item>
          </a-col>

          <a-col :xs="24" :sm="12">
            <a-form-item label="Calories" required>
              <a-input v-model:value="activityDraft.calories"
                placeholder="e.g. 300" />
            </a-form-item>
          </a-col>

          <a-col :xs="24" :sm="12">
            <a-form-item label="Category">
              <a-select v-model:value="activityDraft.activityType" placeholder="Select category">
                <a-select-option v-for="type in activityTypes" :key="type.id" :value="type.id">{{ type.name }}</a-select-option>
              </a-select>
            </a-form-item>
          </a-col>
          
          <a-col :xs="24" :sm="12">
            <a-form-item label="Start" required>
              <a-input v-model:value="activityDraft.started" type="datetime-local" />
            </a-form-item>
          </a-col>
        </a-row>

        <div class="modal-actions">
          <a-button @click="activityModalOpen = false">Cancel</a-button>
          <a-button type="primary" html-type="submit">Save Activity</a-button>
        </div>
      </a-form>
    </a-modal>
  </section>
</template>

<script setup>
import { onMounted } from "vue";
import { storeToRefs } from "pinia";
import { useActivitiesStore } from "./activities.store.js";
import UserSelect from "../../components/common/UserSelect.vue";
import { ACTIVITY_STATUS_OPTIONS } from "./activityStatus.js";
import { useViewUserStore } from '../../stores/viewUser.js'

const viewUser = useViewUserStore()
viewUser.init()
const { isAdmin } = storeToRefs(viewUser)
const activitiesStore = useActivitiesStore();
const {
  filteredCrud,
  crudSearch,
  crudCategory,
  crudStatus,
  activityModalOpen,
  activityDraft,
  activityTypes,
  activityTypesWithAll,
  statusUpdating,
  loading,
  error,
} = storeToRefs(activitiesStore);
const {
  fetchActivities,
  fetchActivityTypes,
  changeStatus,
  openActivityModal,
  deleteActivity,
  saveActivity,
} = activitiesStore;
const statusFilterOptions = [{ value: 'all', label: 'All statuses' }, ...ACTIVITY_STATUS_OPTIONS]
const columns = [
  { title: "Name", dataIndex: "name", key: "name" },
  {
    title: "Description",
    dataIndex: "description",
    key: "description",
    ellipsis: true,
  },
  { title: "Duration", dataIndex: "duration", key: "duration", width: 100 },
  { title: "Calories", dataIndex: "calories", key: "calories", width: 100 },
  { title: "User", dataIndex: "userName", key: "userName" },
  { title: "Category", dataIndex: "activityType", key: "category", width: 120 },
  { title: "Status", dataIndex: "status", key: "status", width: 160 },
  { title: "Started", dataIndex: "startedStr", key: "startedStr", width: 170 },
  { title: "Ended", dataIndex: "endedStr", key: "endedStr", width: 170 },
  { title: "Actions", key: "actions", width: 150, fixed: "right" },
];
onMounted(() => {
  fetchActivityTypes();
  fetchActivities();
});
</script>
<style scoped>
.page-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.filter-card {
  margin-bottom: 16px;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 22px;
}

.status-select {
  width: 140px;
}

.button-icon {
  margin-right: 8px;
}

.error-alert {
  margin-bottom: 16px;
}

@media (max-width: 560px) {
  .page-toolbar {
    align-items: flex-start;
    flex-direction: column;
  }
}
</style>
