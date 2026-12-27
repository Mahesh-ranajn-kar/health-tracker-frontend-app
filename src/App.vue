<template>
  <a-config-provider :theme="antdTheme">
    <RouterView v-if="route.name === 'welcome' || route.name === 'login'" />
    <a-layout v-else class="app-shell">
      <Sidebar />
      <a-layout class="app-main">
        <Header />
        <a-layout-content class="app-content">
          <RouterView />
        </a-layout-content>
      </a-layout>
    </a-layout>

    <a-modal :open="sessionExpiry.active" title="Session expired" :closable="false" :mask-closable="false"
      :keyboard="false" :footer="null" :width="460" centered>
      <div class="session-expired-content">

        <!-- Session expired SVG -->
        <svg viewBox="0 0 100 100" width="110" height="110" aria-hidden="true">
          <circle cx="50" cy="50" r="48" fill="#FFF7ED" />

          <rect x="25" y="40" width="44" height="36" rx="8" fill="#FED7AA" stroke="#EA580C" stroke-width="2.5" />

          <path d="M34 40 V30 A13 13 0 0 1 60 30 V40" fill="none" stroke="#EA580C" stroke-width="4"
            stroke-linecap="round" />

          <circle cx="47" cy="54" r="4" fill="#EA580C" />

          <path d="M47 57 V63" stroke="#EA580C" stroke-width="3" stroke-linecap="round" />

          <circle cx="75" cy="73" r="19" fill="#FFFFFF" stroke="#EA580C" stroke-width="2.5" />

          <path d="M75 62 V73 L82 77" stroke="#EA580C" stroke-width="3" stroke-linecap="round" fill="none" />
        </svg>

        <h2>Please log in again</h2>

        <p class="session-description">
          Your login session has expired. For your security,
          please log in again to continue using PulseTrack.
        </p>

        <!-- Countdown -->
        <div class="session-countdown">
          <p aria-live="polite">
            Automatic logout in
            <strong>{{ seconds }} seconds</strong>
          </p>

          <a-progress :percent="(seconds / SESSION_EXPIRY_SECONDS) * 100" :show-info="false" stroke-color="#EA580C" />
        </div>

        <!-- Logout button -->
        <a-button type="primary" size="large" block @click="logout">
          Logout and sign in again
        </a-button>

      </div>
    </a-modal>

    <a-modal :open="serverUnavailable" title="Server unavailable" :closable="false" :maskClosable="false"
      :keyboard="false" centered>
      <a-result status="error" title="Connection failed" sub-title="Unable to connect to the PulseTrack server.
    Please try again in a few moments." />

      <template #footer>
        <a-button type="primary" @click="clear">
          Close
        </a-button>
      </template>
    </a-modal>
  </a-config-provider>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { sessionExpiry, clearSessionStorage, resetSessionExpiry, SESSION_EXPIRY_SECONDS } from './auth/sessionExpiry.js'
import { usePulseStore } from './stores/pulse.js'
import { storeToRefs } from 'pinia'
import { theme } from 'ant-design-vue'
import Sidebar from './components/sidebar/SideBar.vue'
import Header from './components/header/Header.vue'
import { serverUnavailable, markServerReachable } from './services/serverStatus.js'

const route = useRoute()
const router = useRouter()
const pulseStore = usePulseStore()
const { darkMode, activeBrandColor } = storeToRefs(pulseStore)
onMounted(() => pulseStore.loadSettings())

const seconds = ref(SESSION_EXPIRY_SECONDS)
let logoutTimer
function stopCountdown() {
  clearInterval(logoutTimer)
  logoutTimer = undefined
}

function clear() {
  clearSessionStorage()
  pulseStore.clearSession()
  router.replace({ name: 'login' })
  markServerReachable()
}

function logout() {
  if (sessionExpiry.token !== localStorage.getItem('token')) {
    resetSessionExpiry()
    return
  }
  clear()
}
function updateCountdown() {
  seconds.value = Math.max(0, Math.ceil((sessionExpiry.deadline - Date.now()) / 1000))
  if (seconds.value === 0) logout()
}
watch(() => sessionExpiry.active, active => {
  stopCountdown()
  if (active) {
    updateCountdown()
    logoutTimer = setInterval(updateCountdown, 100)
  }
}, { immediate: true })
onUnmounted(stopCountdown)
const antdTheme = computed(() => ({
  algorithm: darkMode.value ? theme.darkAlgorithm : theme.defaultAlgorithm,
  token: {
    colorPrimary: activeBrandColor.value,
    colorInfo: activeBrandColor.value,
    borderRadius: 10,
    fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif'
  }
}))
</script>

<style scoped></style>
