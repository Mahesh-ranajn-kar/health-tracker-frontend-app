import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue()],
  test: {
    environment: 'jsdom',
    include: ['src/**/*.spec.js'],
    coverage: {
      provider: 'v8',
      include: ['src/auth/**/*.js', 'src/auth/LoginPage.vue', 'src/services/api.js', 'src/services/serverStatus.js', 'src/App.vue', 'src/components/goals/GoalAnalyticsPanel.vue', 'src/components/goals/GoalCard.vue'],
      reporter: ['text', 'html', 'json-summary', 'lcov'],
      thresholds: { lines: 70 },
    },
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
