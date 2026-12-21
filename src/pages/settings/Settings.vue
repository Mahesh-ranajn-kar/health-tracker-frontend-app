<template>
  <section>
    <div class="page-heading">
      <h2>Application Settings</h2>
      <p>Manage your personal appearance, email notifications and login security. Changes save automatically.</p>
    </div>

    <a-card class="settings-card" :bordered="false">
      <a-alert v-if="settingsError" :message="settingsError" type="error" show-icon>
        <template #action><a-button size="small" @click="loadSettings">Retry</a-button></template>
      </a-alert>
      <a-spin :spinning="settingsLoading || settingsSaving">
      <a-form layout="vertical">
        <a-divider orientation="left">Appearance &amp; Theme</a-divider>

        <a-form-item label="Dark Mode" extra="Switch between light and dark surfaces adapted to your selected brand color">
          <a-switch aria-label="Dark Mode" :disabled="!canEdit" :checked="darkMode" checked-children="Dark" un-checked-children="Light" @change="toggleTheme" />
        </a-form-item>

        <a-form-item label="Theme Accent Color" extra="Choose a preset swatch or pick any custom hex color.">
          <div class="theme-picker-wrapper">
            <div class="preset-swatches">
              <button
                v-for="preset in presetColors"
                :key="preset.hex"
                type="button"
                :disabled="!canEdit"
                class="swatch-btn"
                :class="{ active: brandColor.toLowerCase() === preset.hex.toLowerCase() }"
                :style="{ backgroundColor: preset.hex }"
                :title="preset.name"
                @click="onPickColor(preset.hex)"
              >
                <i v-if="brandColor.toLowerCase() === preset.hex.toLowerCase()" class="fa-solid fa-check" />
              </button>
            </div>

            <div class="custom-color-controls">
              <label class="native-color-box">
                <input
                  type="color"
                  :value="brandColor"
                  aria-label="Pick custom theme color"
                  @change="onNativeColorInput"
                  :disabled="!canEdit"
                />
                <span class="color-preview-dot" :style="{ backgroundColor: brandColor }" />
                <span class="hex-label">{{ brandColor.toUpperCase() }}</span>
              </label>

              <a-input
                v-model:value="hexInput"
                :disabled="!canEdit"
                placeholder="#4F46E5"
                :maxlength="7"
                class="hex-text-input"
                @change="onHexTextChange"
              />

              <a-button
                v-if="brandColor.toLowerCase() !== DEFAULT_BRAND_COLOR.toLowerCase()"
                @click="onResetColor" :disabled="!canEdit"
              >
                Reset Default
              </a-button>
            </div>

            <div class="theme-preview-banner">
              <div class="preview-info">
                <span class="preview-badge">Live Theme Preview</span>
                <small>{{ darkMode ? 'Dark Mode Active' : 'Light Mode Active' }} · {{ brandColor.toUpperCase() }}</small>
              </div>
              <a-space>
                <a-button size="small" type="primary">Primary Action</a-button>
                <a-tag :color="activeBrandColor">Accent Tag</a-tag>
              </a-space>
            </div>
          </div>
        </a-form-item>

        <a-divider orientation="left">General Preferences</a-divider>
        <a-form-item label="Email Notifications" extra="Allow email notifications and enable goal reminders.">
          <a-switch aria-label="Email Notifications" :checked="settings.emailEnabled" :disabled="!canEdit"
            checked-children="On" un-checked-children="Off" @change="setEmailEnabled" />
        </a-form-item>
        <a-form-item label="Two-Factor Authentication (OTP)" extra="Send a one-time verification code to your account email after entering your password. Email notifications must be enabled. Only turn this on if the app's mail server is configured and working.">
          <a-switch aria-label="Two-Factor Authentication" :checked="settings.otpEnabled" :disabled="!canEdit"
            checked-children="On" un-checked-children="Off" @change="setOtpEnabled" />
        </a-form-item>
        <a-alert v-if="settings.otpEnabled" type="info" show-icon message="A verification code will be required the next time you sign in." />

      </a-form>
      </a-spin>
    </a-card>
  </section>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { message } from 'ant-design-vue'
import { storeToRefs } from 'pinia'
import { usePulseStore } from '../../stores/pulse.js'
import { DEFAULT_BRAND_COLOR, normalizeHex } from '../../utils/themeUtils.js'
import "./styles.css"

const store = usePulseStore()
const { settings, darkMode, brandColor, activeBrandColor, settingsReady, settingsBusy, settingsLoading, settingsSaving, settingsError } = storeToRefs(store)
const { loadSettings, toggleTheme, setBrandColor, resetBrandColor, setEmailEnabled, setOtpEnabled } = store
const canEdit = computed(() => settingsReady.value && !settingsBusy.value)
onMounted(loadSettings)

const hexInput = ref(brandColor.value.toUpperCase())

watch(brandColor, (val) => {
  hexInput.value = val.toUpperCase()
})

const presetColors = [
  { name: 'Default Indigo', hex: '#4f46e5' },
  { name: 'Royal Blue', hex: '#2563eb' },
  { name: 'Emerald Green', hex: '#059669' },
  { name: 'Rose Pink', hex: '#e11d48' },
  { name: 'Amber Orange', hex: '#d97706' },
  { name: 'Deep Violet', hex: '#7c3aed' },
  { name: 'Teal Cyan', hex: '#0891b2' }
]

function onPickColor(hex) {
  setBrandColor(hex)
}

function onNativeColorInput(event) {
  setBrandColor(event.target.value)
}

async function onHexTextChange() {
  const raw = hexInput.value.trim()
  if (/^#?[0-9A-Fa-f]{6}$/.test(raw)) {
    await setBrandColor(normalizeHex(raw))
  } else {
    message.error("Enter a valid six-digit hex color")
  }
  hexInput.value = brandColor.value.toUpperCase()
}

function onResetColor() {
  resetBrandColor()
}
</script>

