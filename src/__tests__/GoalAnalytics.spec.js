import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import GoalCard from '../components/goals/GoalCard.vue'
import GoalAnalyticsPanel from '../components/goals/GoalAnalyticsPanel.vue'

const analytics = {
  elapsedDays: 3, futureDays: 4, currentRate: 20, requiredRate: 22.5,
  paceStatus: 'BEHIND', historicalRate: 18, historyDays: 28, historyCompletedActivities: 4,
  historyWeeks: ['2026-11-23', '2026-11-30', '2026-12-07', '2026-12-14'].map(weekStart =>
    ({ weekStart, total: 126, completedActivities: 1 })),
  forecastValue: 132, forecastShortfall: 18, predictionStatus: 'AVAILABLE'
}
const goal = {
  id: 1, title: 'Weekly movement', status: 'IN_PROGRESS', metric: 'MINUTES', unit: 'minutes',
  currentValue: 60, targetValue: 150, remaining: 90, progressPercent: 40, daysLeft: 5,
  reminderEnabled: false, analytics
}
const panel = (overrides = {}, goalOverrides = {}) => mount(GoalAnalyticsPanel, {
  props: { goal: { ...goal, ...goalOverrides, analytics: { ...analytics, ...overrides } } }
})

describe('Goal analytics panel', () => {
  it('shows backend-calculated rates, forecast shortfall and actual historical totals', () => {
    const view = panel()
    expect(view.text()).toContain('20 minutes/day')
    expect(view.text()).toContain('22.5 minutes/day')
    expect(view.text()).toContain('18 minutes/day')
    expect(view.text()).toContain('132 / 150 minutes')
    expect(view.text()).toContain('Shortfall: 18 minutes')
    expect(view.text()).toContain('Behind pace')
    expect(view.text()).toContain('4 completed activities in 28 days')
    expect(view.get('summary').text()).toBe('View history and forecast chart')
    expect(view.findAll('.chart-row')).toHaveLength(7)
    expect(view.text()).toContain('2026-11-23')
    expect(view.get('.forecast-fill').attributes('style')).toContain('88%')
    view.unmount()
  })

  it('does not make up a forecast when historical records are absent', () => {
    const view = panel({ historicalRate: null, forecastValue: null, forecastShortfall: null,
      historyCompletedActivities: 0, historyWeeks: [], predictionStatus: 'INSUFFICIENT_HISTORY' })
    expect(view.text()).toContain('Not enough history yet')
    expect(view.text()).toContain('20 minutes/day')
    expect(view.find('.prediction-number').exists()).toBe(false)
    expect(view.find('details').exists()).toBe(false)
    view.unmount()
  })

  it('indicates an on-track prediction and responds to new API values', async () => {
    const view = panel()
    await view.setProps({ goal: { ...goal, currentValue: 90, analytics: { ...analytics,
      currentRate: 30, requiredRate: 15, paceStatus: 'ON_TRACK', forecastValue: 162, forecastShortfall: 0 } } })
    expect(view.text()).toContain('On track')
    expect(view.text()).toContain('162 / 150 minutes')
    expect(view.text()).toContain('Target within reach')
    expect(view.text()).toContain('30 minutes/day')
    expect(view.text()).not.toContain('Shortfall: 18')
    view.unmount()
  })

  it.each([
    ['DUE_TODAY', 'DUE_TODAY', 'This goal is due today'],
    ['COMPLETED', 'COMPLETED', 'Goal achieved. A forecast is no longer needed.'],
    ['MISSED', 'ENDED', 'The week has ended']
  ])('handles %s without extrapolating', (paceStatus, predictionStatus, message) => {
    const view = panel({ paceStatus, predictionStatus, requiredRate: null, forecastValue: null, forecastShortfall: null, futureDays: 0 })
    expect(view.text()).toContain(message)
    expect(view.find('.prediction-number').exists()).toBe(false)
    expect(view.find('.forecast-fill').exists()).toBe(false)
    if (paceStatus === 'DUE_TODAY') expect(view.text()).toContain('90 minutes left today')
    view.unmount()
  })

  it('shows an explicit no-target state and handles an older API without analytics', async () => {
    const view = panel({ paceStatus: 'NO_TARGET', predictionStatus: 'NO_TARGET' }, { metric: 'ACTIVITIES', targetValue: 0 })
    expect(view.text()).toContain('Group activities to set a target')
    expect(view.find('.forecast').exists()).toBe(false)
    await view.setProps({ goal: { ...goal, analytics: undefined } })
    expect(view.find('section').exists()).toBe(false)
    view.unmount()
  })

  it('shows the full upcoming week without treating today as elapsed', () => {
    const view = panel({ paceStatus: 'UPCOMING', elapsedDays: 0, futureDays: 7, currentRate: null,
      requiredRate: 150 / 7, forecastValue: 126, forecastShortfall: 24 })
    expect(view.text()).toContain('7 days in the goal week')
    expect(view.text()).toContain('The goal week has not started yet.')
    expect(view.text()).toContain('21.43 minutes/day')
    view.unmount()
  })

  it('explains that grouped activity history is a proxy for task completion', () => {
    const view = panel({ currentRate: 0.5, requiredRate: 1.5, historyCompletedActivities: 1 }, { metric: 'ACTIVITIES', unit: 'activities' })
    expect(view.text()).toContain('0.5 activities/day')
    expect(view.text()).toContain('1 completed activity in 28 days')
    expect(view.text()).toContain('Past completed activities estimate how quickly you can finish the grouped tasks.')
    view.unmount()
  })

  it('is included in the shared read-only goal card', () => {
    const view = mount(GoalCard, {
      props: { goal },
      global: { stubs: { 'a-card': { template: '<article><slot /></article>' }, 'a-tag': true, 'a-progress': true } }
    })
    expect(view.findComponent(GoalAnalyticsPanel).exists()).toBe(true)
    expect(view.text()).toContain('Historical prediction')
    expect(view.text()).toContain('132 / 150 minutes')
    expect(view.findAll('button')).toHaveLength(0)
    view.unmount()
  })
})
