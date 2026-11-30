import { defineStore } from 'pinia'
import { ref, computed, watch } from 'vue'
import { message } from 'ant-design-vue'
import { DEFAULT_BRAND_COLOR, normalizeHex, applyBrandTheme, generateBrandPalette } from '../utils/themeUtils.js'


export const usePulseStore = defineStore('pulse', () => {

    const read = (key, fallback) => {
        try {
            const value = localStorage.getItem(key)
            return value ? JSON.parse(value) : fallback
        } catch { return fallback }
    }

    const readString = (key, fallback) => {
        try {
            const value = localStorage.getItem(key)
            if (!value) return fallback
            // Handle both JSON-encoded strings and raw hex strings
            const parsed = value.startsWith('"') ? JSON.parse(value) : value
            return parsed || fallback
        } catch { return fallback }
    }

    const currentUser = ref(read("user", read("user", {})));

    const darkMode = ref(read('pulsetrack_dark', false)), globalSearch = ref('')

    const brandColor = ref(normalizeHex(readString('pulsetrack_brand_color', DEFAULT_BRAND_COLOR)))

    const settings = ref(read('pulsetrack_settings', {
        realtimeSync: true,
        weeklyDigest: true,
        retention: '90 Days',
        brandColor: DEFAULT_BRAND_COLOR
    }))

    const activeBrandColor = computed(() => {
        const { hexMap } = generateBrandPalette(brandColor.value)
        return darkMode.value ? hexMap[400] : hexMap[600]
    })

    const setCurrentUser = user => {
        currentUser.value = user
    }

    function toggleTheme() {
        darkMode.value = !darkMode.value;
        message.success(darkMode.value ? "Switched to Dark Mode" : "Switched to Light Mode");
    }

    async function setBrandColor(color, { persist = true, notify = false } = {}) {
        const normalized = normalizeHex(color)
        brandColor.value = normalized
        settings.value.brandColor = normalized
        applyBrandTheme(normalized, darkMode.value)

        if (persist) {
            localStorage.setItem('pulsetrack_brand_color', normalized)
            localStorage.setItem('pulsetrack_settings', JSON.stringify(settings.value))

            // TODO: Call your backend API here later to persist the user's color preference:
            // await api.put('/user/preferences/theme', { brandColor: normalized, darkMode: darkMode.value })
        }

        if (notify) {
            message.success(`Theme color updated to ${normalized.toUpperCase()}`)
        }
    }

    function resetBrandColor() {
        setBrandColor(DEFAULT_BRAND_COLOR, { persist: true, notify: true })
    }

    async function saveSettings() {
        const normalized = normalizeHex(settings.value.brandColor || brandColor.value)
        settings.value.brandColor = normalized
        brandColor.value = normalized
        localStorage.setItem('pulsetrack_brand_color', normalized)
        localStorage.setItem('pulsetrack_settings', JSON.stringify(settings.value))
        applyBrandTheme(normalized, darkMode.value)

        // TODO: Call your backend API here later to save user settings & theme color:
        // await api.put('/user/settings', settings.value)

        message.success('Settings saved successfully!')
    }

    watch(
        darkMode,
        (v) => {
            document.documentElement.classList.toggle("dark", v);
            localStorage.setItem("pulsetrack_dark", JSON.stringify(v));
        },
        { immediate: true },
    );

    watch([darkMode, brandColor], ([isDark, color]) => {
        document.documentElement.classList.toggle('dark', isDark)
        localStorage.setItem('pulsetrack_dark', JSON.stringify(isDark))
        applyBrandTheme(color, isDark)
    }, { immediate: true })

    




    return {
        currentUser,
        setCurrentUser,
        darkMode,
        brandColor,
        activeBrandColor,
        toggleTheme,
        settings,
        saveSettings,
        setBrandColor,
        resetBrandColor
    }
})
