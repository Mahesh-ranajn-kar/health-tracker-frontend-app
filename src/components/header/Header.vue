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
                    <div><strong>{{ item.message }}</strong><small>{{ formatDate(item.createdAt) }}</small>
                      <a-button type="link" size="small" @click="viewPost(item)">View post</a-button>
                    </div>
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
import { computed, onMounted, onUnmounted, reactive, ref } from "vue";
import { notification } from "ant-design-vue";
import { sessionExpiry } from "../../auth/sessionExpiry.js";
import { notificationService } from "../../pages/tweets/notificationService.js";
import { useRoute, useRouter } from "vue-router";
import { storeToRefs } from "pinia";
import { usePulseStore } from "../../stores/pulse.js";
const route = useRoute();
const router = useRouter();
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

let pollingTimer
let disposed = false
let receivedInitial = false
let knownIds = new Set()

async function loadNotifications(background = false) {
  const token = localStorage.getItem("token")
  if (!token || sessionExpiry.active || notificationsLoading.value || markingAll.value || marking.size || disposed) return;
  notificationsLoading.value = true;
  notificationError.value = "";
  try {
    const entries = await notificationService.list()
    if (disposed || token !== localStorage.getItem("token")) return
    const fresh = entries.filter(item => !item.read && item.kind === 'POST' && !knownIds.has(item.id))
    if (receivedInitial && fresh.length) {
      // The bell preserves every item; show at most one toast per poll.
      const newest = fresh[0]
      notification.info({
        message: fresh.length > 1 ? `${fresh.length} new community posts` : newest.message,
        description: fresh.length > 1 ? 'Check your notifications.' : 'Open Community Tweets to view the update.',
        key: 'community-posts',
        duration: 5
      })
    }
    receivedInitial = true
    knownIds = new Set(entries.map(item => item.id))
    notifications.value = entries
  } catch {
    if (!background) notificationError.value = "Could not load notifications.";
  } finally {
    notificationsLoading.value = false;
  }
}

async function viewPost(item) {
  await markRead(item)
  router.push({ name: 'tweets', query: { postId: item.tweetId } })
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

onMounted(() => {
  loadNotifications()
  pollingTimer = setInterval(() => loadNotifications(true), 5000)
})
onUnmounted(() => {
  disposed = true
  clearInterval(pollingTimer)
  notification.destroy('community-posts')
})
</script>

<style scoped src="./styles.css"></style>

