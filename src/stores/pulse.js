import { defineStore } from 'pinia'
import { ref, computed, watch } from 'vue'
import { message } from 'ant-design-vue'
import { DEFAULT_BRAND_COLOR, normalizeHex, applyBrandTheme, generateBrandPalette } from '../utils/themeUtils.js'
import { settingsService } from '../pages/settings/settingsService.js'

const defaults = () => ({
  darkMode: false,
  brandColor: DEFAULT_BRAND_COLOR,
  emailEnabled: false,
  otpEnabled: false
})
const readUser = () => {
  try {
    return JSON.parse(localStorage.getItem('user') || '{}')
  } catch {
    return {}
  }
}
const token = () => localStorage.getItem('token')

export const usePulseStore = defineStore('pulse', () => {
  const currentUser = ref(readUser())
  const settings = ref(defaults())
  const settingsReady = ref(false)
  const settingsLoading = ref(false)
  const settingsSaving = ref(false)
  const settingsError = ref('')
  const globalSearch = ref('')
  let generation = 0

  const darkMode = computed(() => settings.value.darkMode)
  const brandColor = computed(() => settings.value.brandColor)
  const activeBrandColor = computed(() => {
    const { hexMap } = generateBrandPalette(brandColor.value)
    return darkMode.value ? hexMap[400] : hexMap[600]
  })
  const settingsBusy = computed(() => settingsLoading.value || settingsSaving.value)

  function resetSettings() {
    generation++
    settings.value = defaults()
    settingsReady.value = false
    settingsLoading.value = false
    settingsSaving.value = false
    settingsError.value = ''
  }

  function setCurrentUser(user) {
    if (user?.id !== currentUser.value?.id) resetSettings()
    currentUser.value = user || {}
  }

  function clearSession() {
    currentUser.value = {}
    resetSettings()
  }

  async function loadSettings() {
    if (!token() || settingsLoading.value || settingsSaving.value) return
    const request = ++generation
    const session = token()
    const isCurrent = () => request === generation && session === token()
    settingsLoading.value = true
    settingsError.value = ''
    try {
      const result = await settingsService.getSettings()
      if (isCurrent()) {
        settings.value = result
        settingsReady.value = true
      }
    } catch (error) {
      if (isCurrent()) {
        settingsReady.value = false
        settingsError.value = error.response?.data?.message || 'Could not load your settings'
      }
    } finally {
      if (isCurrent()) settingsLoading.value = false
    }
  }

  // Save just the changed fields. Never reuse another account's browser preferences.
  async function saveSettings(changes) {
    if (!settingsReady.value || settingsBusy.value || !token()) return false
    const request = generation
    const session = token()
    const isCurrent = () => request === generation && session === token()
    settingsSaving.value = true
    try {
      const result = await settingsService.updateSettings(changes)
      if (!isCurrent()) return false
      settings.value = result
      message.success('Settings saved successfully')
      return true
    } catch (error) {
      if (isCurrent()) message.error(error.response?.data?.message || 'Could not save your settings')
      return false
    } finally {
      if (isCurrent()) settingsSaving.value = false
    }
  }

  function toggleTheme(checked) {
    return saveSettings({ darkMode: typeof checked === 'boolean' ? checked : !darkMode.value })
  }

  function setBrandColor(color) {
    return saveSettings({ brandColor: normalizeHex(color) })
  }

  function resetBrandColor() {
    return setBrandColor(DEFAULT_BRAND_COLOR)
  }

  function setEmailEnabled(enabled) {
    if (!enabled && settings.value.otpEnabled) {
      message.error('Turn off two-factor authentication before disabling email notifications.')
      return
    }
    return saveSettings({ emailEnabled: enabled })
  }

  function setOtpEnabled(enabled) {
    if (enabled && !settings.value.emailEnabled) {
      message.error('Enable email notifications before enabling two-factor authentication.')
      return
    }
    return saveSettings({ otpEnabled: enabled })
  }

  watch([darkMode, brandColor], ([isDark, color]) => {
    document.documentElement.classList.toggle('dark', isDark)
    applyBrandTheme(color, isDark)
  }, { immediate: true })

  return {
    currentUser, setCurrentUser, clearSession, globalSearch,
    settings, settingsReady, settingsBusy, settingsLoading, settingsSaving, settingsError,
    loadSettings, saveSettings, darkMode, brandColor, activeBrandColor,
    toggleTheme, setBrandColor, resetBrandColor, setEmailEnabled, setOtpEnabled
  }
})
