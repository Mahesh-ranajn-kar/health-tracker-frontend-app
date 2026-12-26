<template>
  <section v-if="analytics" class="analytics" aria-label="Goal progress and prediction">
    <div class="analytics-heading">
      <h4>Rate of progress</h4>
      <span class="pace-label" :data-state="analytics.paceStatus">{{ paceLabel }}</span>
    </div>

    <p v-if="analytics.paceStatus === 'NO_TARGET'" class="note">Group activities to set a target and calculate your pace.</p>
    <template v-else>
      <div class="rate-grid">
        <div class="rate">
          <span>Current pace</span>
          <strong>{{ rate(analytics.currentRate) }}</strong>
          <small>{{ analytics.elapsedDays }} of 7 days elapsed</small>
        </div>
        <div class="rate">
          <span>Required pace</span>
          <strong>{{ rate(analytics.requiredRate) }}</strong>
          <small v-if="analytics.paceStatus === 'DUE_TODAY'">{{ value(goal.remaining) }} {{ goal.unit }} left today</small>
          <small v-else-if="analytics.paceStatus === 'UPCOMING'">7 days in the goal week</small>
          <small v-else>{{ analytics.futureDays }} days after today</small>
        </div>
      </div>
      <p v-if="analytics.paceStatus === 'UPCOMING'" class="note">The goal week has not started yet.</p>
      <p v-else class="note">Current pace includes today's progress. Required pace uses the full days after today.</p>

      <div class="forecast">
        <h4>Historical prediction</h4>
        <div v-if="analytics.predictionStatus === 'AVAILABLE'" class="prediction-result">
          <div>
            <span class="note">Estimated end-of-week total</span>
            <strong class="prediction-number">{{ value(analytics.forecastValue) }} <small>/ {{ value(goal.targetValue) }} {{ goal.unit }}</small></strong>
          </div>
          <span class="prediction-outcome" :data-state="analytics.forecastShortfall > 0 ? 'BEHIND' : 'ON_TRACK'">
            {{ analytics.forecastShortfall > 0 ? `Shortfall: ${value(analytics.forecastShortfall)} ${goal.unit}` : 'Target within reach' }}
          </span>
        </div>
        <p v-else class="note">{{ predictionMessage }}</p>

        <template v-if="analytics.historyCompletedActivities > 0">
          <p class="history-note">
            Historical pace: <strong>{{ rate(analytics.historicalRate) }}</strong>
            <span> · {{ analytics.historyCompletedActivities }} completed {{ analytics.historyCompletedActivities === 1 ? 'activity' : 'activities' }} in {{ analytics.historyDays }} days</span>
          </p>
          <details class="forecast-details">
            <summary>View history and forecast chart</summary>
            <div class="chart" role="group" :aria-label="`Weekly history and goal totals in ${goal.unit}`">
              <p class="chart-heading">Past weekly totals ({{ goal.unit }})</p>
              <div v-for="week in analytics.historyWeeks" :key="week.weekStart" class="chart-row">
                <span>{{ week.weekStart }}</span>
                <div class="track" aria-hidden="true"><div class="fill history-fill" :style="{ width: width(week.total) }" /></div>
                <strong>{{ value(week.total) }}</strong>
              </div>
              <p class="chart-heading">Goal week ({{ goal.unit }})</p>
              <div v-for="row in goalRows" :key="row.label" class="chart-row">
                <span>{{ row.label }}</span>
                <div class="track" aria-hidden="true"><div class="fill" :class="row.kind" :style="{ width: width(row.total) }" /></div>
                <strong>{{ value(row.total) }}</strong>
              </div>
            </div>
          </details>
          <p class="note">
            Based on the four complete weeks before this goal (before the current week for upcoming goals),
            including days with no completed activities.
            <template v-if="goal.metric === 'ACTIVITIES'">Past completed activities estimate how quickly you can finish the grouped tasks. </template>
            An estimate, not a guarantee.
          </p>
        </template>
      </div>
    </template>
  </section>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({ goal: { type: Object, required: true } })
const analytics = computed(() => props.goal.analytics)
const paceLabels = {
  NO_TARGET: 'No target', COMPLETED: 'Achieved', MISSED: 'Week ended',
  UPCOMING: 'Upcoming', DUE_TODAY: 'Due today', ON_TRACK: 'On track', BEHIND: 'Behind pace'
}
const predictionMessages = {
  INSUFFICIENT_HISTORY: 'Not enough history yet. Complete activities in earlier weeks to unlock a prediction.',
  COMPLETED: 'Goal achieved. A forecast is no longer needed.',
  ENDED: 'The week has ended. The progress above is the final recorded result.',
  DUE_TODAY: 'This goal is due today. There are no full days left to forecast.',
  NO_TARGET: 'Set a goal target to see a prediction.'
}
const paceLabel = computed(() => paceLabels[analytics.value?.paceStatus] ?? 'Unavailable')
const predictionMessage = computed(() => predictionMessages[analytics.value?.predictionStatus] ?? 'Prediction unavailable.')
const formatter = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 2 })
const value = number => number == null ? '—' : formatter.format(number)
const rate = number => number == null ? '—' : `${value(number)} ${props.goal.unit}/day`
const goalRows = computed(() => [
  { label: 'Actual', total: props.goal.currentValue, kind: 'actual-fill' },
  ...(analytics.value?.forecastValue == null ? [] : [
    { label: 'Predicted', total: analytics.value.forecastValue, kind: 'forecast-fill' }
  ]),
  { label: 'Target', total: props.goal.targetValue, kind: 'target-fill' }
])
const chartMax = computed(() => Math.max(1,
  ...(analytics.value?.historyWeeks ?? []).map(week => week.total),
  ...goalRows.value.map(row => row.total)
))
const width = number => `${Math.max(0, Math.min(100, number / chartMax.value * 100))}%`
</script>

<style scoped>
.analytics {
  margin-top: 16px;
  padding-top: 14px;
  border-top: 1px solid var(--pt-border);
  min-width: 0;
}
.analytics-heading, .prediction-result { display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; flex-wrap: wrap; }
h4 { font-size: 13px; font-weight: 700; color: var(--pt-text); margin: 0 0 8px; }
.pace-label, .prediction-outcome { color: var(--pt-muted); font-weight: 600; font-size: 11px; }
[data-state="ON_TRACK"], [data-state="COMPLETED"] { color: #15803d; }
[data-state="BEHIND"], [data-state="DUE_TODAY"], [data-state="MISSED"] { color: #b45309; }
:global(.dark) [data-state="ON_TRACK"], :global(.dark) [data-state="COMPLETED"] { color: #4ade80; }
:global(.dark) [data-state="BEHIND"], :global(.dark) [data-state="DUE_TODAY"], :global(.dark) [data-state="MISSED"] { color: #fbbf24; }
.rate-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(103px, 100%), 1fr)); gap: 8px; }
.rate { padding: 9px; border: 1px solid var(--pt-border); border-radius: 8px; min-width: 0; overflow-wrap: anywhere; }
.rate span, .rate small { color: var(--pt-muted); font-size: 11px; display: block; }
.rate strong { display: block; color: var(--pt-text); font-size: 15px; line-height: 1.4; margin: 3px 0; }
.note { color: var(--pt-muted); font-size: 11px; line-height: 1.5; margin: 7px 0 0; }
.forecast { margin-top: 14px; padding: 10px 12px; border: 1px solid var(--pt-border); border-radius: 10px; }
.prediction-number { display: block; font-size: 20px; color: var(--pt-primary); line-height: 1.3; overflow-wrap: anywhere; }
.prediction-number small { font-size: 11px; color: var(--pt-muted); font-weight: 500; }
.prediction-outcome { align-self: flex-end; }
.history-note { color: var(--pt-muted); font-size: 12px; margin: 10px 0 0; line-height: 1.5; }
.history-note strong { color: var(--pt-text); }
.forecast-details { margin-top: 10px; color: var(--pt-text); font-size: 12px; }
.forecast-details summary { color: var(--pt-primary); cursor: pointer; font-weight: 600; line-height: 1.5; }
.chart { margin: 10px 0 0; }
.chart-heading { color: var(--pt-muted); font-size: 11px; font-weight: 600; margin: 10px 0 4px; }
.chart-row { display: grid; grid-template-columns: 76px minmax(0,1fr) max-content; gap: 5px; align-items: center; margin: 6px 0; font-size: 10px; }
.chart-row > span { color: var(--pt-muted); }
.track { background: var(--pt-border); border-radius: 4px; height: 8px; overflow: hidden; }
.fill { height: 100%; border-radius: 4px; }
.history-fill { background: #64748b; }
.actual-fill { background: var(--pt-primary); }
.forecast-fill { background: #0e7490; }
.target-fill { background: #94a3b8; }
.chart-row strong { text-align: right; color: var(--pt-text); font-variant-numeric: tabular-nums; }
</style>
