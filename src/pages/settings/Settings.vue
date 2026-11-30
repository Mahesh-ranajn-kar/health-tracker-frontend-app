<template>
  <section>
    <div class="page-heading">
      <h2>Application Settings</h2>
      <p>Configure appearance, theme colors, notifications, and telemetry preferences.</p>
    </div>

    <a-card class="settings-card" :bordered="false">
      <a-form layout="vertical">
        <a-divider orientation="left">Appearance &amp; Theme</a-divider>

        <a-form-item label="Dark Mode" extra="Switch between light and dark surfaces adapted to your selected brand color">
          <a-switch :checked="darkMode" checked-children="Dark" un-checked-children="Light" @change="toggleTheme" />
        </a-form-item>

        <a-form-item label="Theme Accent Color" extra="Choose a preset swatch or pick any custom hex color.">
          <div class="theme-picker-wrapper">
            <div class="preset-swatches">
              <button
                v-for="preset in presetColors"
                :key="preset.hex"
                type="button"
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
                  @input="onNativeColorInput"
                />
                <span class="color-preview-dot" :style="{ backgroundColor: brandColor }" />
                <span class="hex-label">{{ brandColor.toUpperCase() }}</span>
              </label>

              <a-input
                v-model:value="hexInput"
                placeholder="#4F46E5"
                :maxlength="7"
                class="hex-text-input"
                @change="onHexTextChange"
              />

              <a-button
                v-if="brandColor.toLowerCase() !== DEFAULT_BRAND_COLOR.toLowerCase()"
                @click="onResetColor"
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

        <!-- <a-divider orientation="left">General Preferences</a-divider>
        <a-form-item label="Real-time Activity Stream Sync" extra="Automatically poll server for new user events every 5s">
          <a-switch v-model:checked="settings.realtimeSync" checked-children="On" un-checked-children="Off" />
        </a-form-item>
        <a-form-item label="Email Weekly Digest" extra="Send summary report of top active users every Monday">
          <a-switch v-model:checked="settings.weeklyDigest" checked-children="On" un-checked-children="Off" />
        </a-form-item>

        <a-divider orientation="left">Security &amp; Data Retention</a-divider>
        <a-form-item label="Activity Log Retention Period">
          <a-select v-model:value="settings.retention" style="max-width: 320px">
            <a-select-option value="30 Days">30 Days</a-select-option>
            <a-select-option value="90 Days">90 Days</a-select-option>
            <a-select-option value="1 Year">1 Year</a-select-option>
            <a-select-option value="Forever">Forever</a-select-option>
          </a-select>
        </a-form-item>

        <div class="form-actions">
          <a-button type="primary" @click="saveSettings">Save Changes</a-button>
        </div> -->

      </a-form>
    </a-card>
  </section>
</template>

<script setup>
import { ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { usePulseStore } from '../../stores/pulse.js'
import { DEFAULT_BRAND_COLOR, normalizeHex } from '../../utils/themeUtils.js'
import "./styles.css"

const store = usePulseStore()
const { settings, darkMode, brandColor, activeBrandColor } = storeToRefs(store)
const { saveSettings, toggleTheme, setBrandColor, resetBrandColor } = store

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
  setBrandColor(hex, { persist: true, notify: false })
}

function onNativeColorInput(event) {
  setBrandColor(event.target.value, { persist: true, notify: false })
}

function onHexTextChange() {
  const raw = hexInput.value.trim()
  if (/^#?[0-9A-Fa-f]{6}$/.test(raw)) {
    setBrandColor(normalizeHex(raw), { persist: true, notify: false })
  }
}

function onResetColor() {
  resetBrandColor()
}
</script>

