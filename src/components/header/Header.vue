<template>
  <a-layout-header class="topbar">
    <div class="topbar-title">
      <strong>{{ pageTitle }}</strong>
      <span v-if="route.name !== 'dashboard'">Monitor your users, activities, and platform metrics.</span>
    </div>
    <div class="topbar-actions">

      <!-- <a-input v-model:value="globalSearch" placeholder="Search users, activities..." allow-clear class="global-search">
        <template #prefix><i class="fa-solid fa-magnifying-glass" /></template>
      </a-input> -->

      <a-tooltip :title="darkMode ? 'Switch to light mode' : 'Switch to dark mode'">
        <a-button shape="circle" size="large" :disabled="!settingsReady || settingsBusy" @click="toggleTheme">
          <i :class="darkMode ? 'fa-solid fa-sun' : 'fa-solid fa-moon'" />
        </a-button>
      </a-tooltip>
      <a-popover trigger="click" placement="bottomRight" @open-change="openNotifications">
        <template #content>
          <div class="notification-popover">
            <div class="notification-heading">
              <strong>Notifications</strong>
              <a-button size="small" type="link" :disabled="!unreadCount" :loading="markingAll" @click="markAllRead">
                Mark all read
              </a-button>
            </div>
            <a-alert v-if="notificationError" :message="notificationError" type="error" show-icon />
            <a-list
              size="small"
              :loading="notificationsLoading"
              :data-source="notifications"
              :locale="{ emptyText: 'No notifications' }"
            >
              <template #renderItem="{ item }">
                <a-list-item>
                  <div class="notification-item">
                    <a-badge :status="item.read ? 'default' : 'processing'" />
                    <div><strong>{{ item.message }}</strong><small>{{ formatDate(item.createdAt) }}</small></div>
                  </div>
                  <template v-if="!item.read" #actions>
                    <a-button size="small" type="link" :loading="marking.has(item.id)" @click="markRead(item)">Mark read</a-button>
                  </template>
                </a-list-item>
              </template>
            </a-list>
          </div>
        </template>
        <a-badge :count="unreadCount" :offset="[-3, 3]">
          <a-button shape="circle" size="large" aria-label="Notifications"><i class="fa-regular fa-bell" aria-hidden="true" /></a-button>
        </a-badge>
      </a-popover>
    </div>
  </a-layout-header>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from "vue";
import { notificationService } from "../../pages/tweets/notificationService.js";
import { useRoute } from "vue-router";
import { storeToRefs } from "pinia";
import { usePulseStore } from "../../stores/pulse.js";
const route = useRoute();
const { darkMode, globalSearch, settingsReady, settingsBusy } = storeToRefs(usePulseStore());
const { toggleTheme } = usePulseStore();

const titles = {
  dashboard: "Dashboard",
  users: "User Management",
  activities: "Activity Feed",
  "manage-activities": "Manage Activities",
  goals: "Weekly Goals",
  profile: "My Profile",
  analytics: "Deep Analytics",
  settings: "Settings",
  tweets: "Community Tweets",
  chatbot: "AI Assistant",
};
const pageTitle = computed(() => titles[route.name] || "PulseTrack");
const notifications = ref([]);
const notificationsLoading = ref(false);
const notificationError = ref("");
const marking = reactive(new Set());
const markingAll = ref(false);
const unreadCount = computed(() => notifications.value.filter((item) => !item.read).length);

async function loadNotifications() {
  if (!localStorage.getItem("token") || notificationsLoading.value) return;
  notificationsLoading.value = true;
  notificationError.value = "";
  try {
    notifications.value = await notificationService.list();
  } catch {
    notificationError.value = "Could not load notifications.";
  } finally {
    notificationsLoading.value = false;
  }
}

function openNotifications(open) {
  if (open) loadNotifications();
}

async function markRead(item) {
  if (item.read || marking.has(item.id)) return;
  marking.add(item.id);
  notificationError.value = "";
  try {
    await notificationService.markRead(item.id);
    notifications.value = notifications.value.map((entry) => entry.id === item.id ? { ...entry, read: true } : entry);
  } catch {
    notificationError.value = "Could not mark the notification as read.";
  } finally {
    marking.delete(item.id);
  }
}

async function markAllRead() {
  if (markingAll.value) return;
  markingAll.value = true;
  notificationError.value = "";
  try {
    await notificationService.markAllRead();
    notifications.value = notifications.value.map((item) => ({ ...item, read: true }));
  } catch {
    notificationError.value = "Could not mark notifications as read.";
  } finally {
    markingAll.value = false;
  }
}

function formatDate(value) {
  return value ? new Date(value).toLocaleString() : "";
}

onMounted(loadNotifications);
</script>

<style scoped src="./styles.css"></style>

