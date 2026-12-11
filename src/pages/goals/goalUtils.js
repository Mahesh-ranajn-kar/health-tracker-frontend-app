// Pure helpers for weekly goals. Weeks run Monday to Sunday and are identified by the
// ISO date (YYYY-MM-DD) of their Monday, exactly as the backend does.

export const DAY_OPTIONS = [
  { value: 'MON', label: 'Mon' },
  { value: 'TUE', label: 'Tue' },
  { value: 'WED', label: 'Wed' },
  { value: 'THU', label: 'Thu' },
  { value: 'FRI', label: 'Fri' },
  { value: 'SAT', label: 'Sat' },
  { value: 'SUN', label: 'Sun' }
]

export const METRIC_OPTIONS = [
  { value: 'ACTIVITIES', label: 'Activities', unit: 'activities' },
  { value: 'MINUTES', label: 'Minutes', unit: 'minutes' },
  { value: 'CALORIES', label: 'Calories', unit: 'kcal' }
]

// Brand colours: indigo -> violet gradient for "in progress", emerald for done.
export const STATUS_META = {
  COMPLETED: { label: 'Completed', color: 'success', stroke: '#10b981' },
  IN_PROGRESS: { label: 'In progress', color: 'processing', stroke: { from: '#4f46e5', to: '#8b5cf6' } },
  UPCOMING: { label: 'Upcoming', color: 'default', stroke: '#94a3b8' },
  MISSED: { label: 'Missed', color: 'error', stroke: '#f87171' }
}

export const statusMeta = (status) => STATUS_META[status] || STATUS_META.IN_PROGRESS

const pad = (n) => String(n).padStart(2, '0')

export function toISODate(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** Parses YYYY-MM-DD as a local date (midnight), avoiding the UTC shift of new Date('YYYY-MM-DD'). */
export function parseISODate(value) {
  const [y, m, d] = String(value).slice(0, 10).split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function addDays(isoDate, days) {
  const d = parseISODate(isoDate)
  d.setDate(d.getDate() + days)
  return toISODate(d)
}

/** The Monday (YYYY-MM-DD) of the week containing `date`. */
export function weekStartOf(date = new Date()) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7))
  return toISODate(d)
}

const dayMonth = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' })
const dayMonthYear = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

/** "23 Nov – 29 Nov 2026" */
export function formatWeekRange(weekStart) {
  const start = parseISODate(weekStart)
  const end = parseISODate(addDays(weekStart, 6))
  return start.getFullYear() === end.getFullYear()
    ? `${dayMonth.format(start)} – ${dayMonthYear.format(end)}`
    : `${dayMonthYear.format(start)} – ${dayMonthYear.format(end)}`
}

/** "This week", "Next week", "Last week" or "Week of 7 Dec". */
export function weekLabel(weekStart, today = new Date()) {
  const current = weekStartOf(today)
  if (weekStart === current) return 'This week'
  if (weekStart === addDays(current, 7)) return 'Next week'
  if (weekStart === addDays(current, -7)) return 'Last week'
  return `Week of ${dayMonth.format(parseISODate(weekStart))}`
}

/** True when the activity's start (in the user's local time) falls inside the week. */
export function activityInWeek(activity, weekStart) {
  const started = new Date(activity?.started)
  if (Number.isNaN(started.getTime())) return false
  const day = toISODate(started)
  return day >= weekStart && day <= addDays(weekStart, 6)
}

// ---- activity values: mirror ie.setu.utils.GoalCalculator so the form can preview progress ----

const NUMBER = /\d+(?:\.\d+)?/
const HOURS = /(\d+(?:\.\d+)?)\s*(?:h|hr|hrs|hour|hours)(?![a-z])/i
const MINUTES = /(\d+(?:\.\d+)?)\s*(?:m|min|mins|minute|minutes)(?![a-z])/i

const firstNumber = (text) => {
  const match = NUMBER.exec(String(text ?? ''))
  return match ? parseFloat(match[0]) : 0
}

/** "30", "45 mins", "1.5 hours", "1h 30m" -> whole minutes. */
export function durationMinutes(text) {
  const value = String(text ?? '')
  if (!value.trim()) return 0
  const h = HOURS.exec(value)
  const m = MINUTES.exec(value)
  const total = !h && !m ? firstNumber(value) : (h ? parseFloat(h[1]) : 0) * 60 + (m ? parseFloat(m[1]) : 0)
  return Math.round(total)
}

export const caloriesOf = (text) => Math.round(firstNumber(text))

/** What one activity adds to a goal that measures `metric`. */
export function activityValue(activity, metric) {
  if (metric === 'MINUTES') return durationMinutes(activity?.duration)
  if (metric === 'CALORIES') return caloriesOf(activity?.calories)
  return 1
}

export function progressPercent(current, target) {
  if (!(target > 0) || !(current > 0)) return 0
  return Math.min(100, Math.floor((current * 100) / target))
}

export const unitOf = (metric) => (METRIC_OPTIONS.find((m) => m.value === metric) || METRIC_OPTIONS[0]).unit

// ---- display text ----

/** "Mon, Wed, Fri at 18:00" or "Reminders off". */
export function reminderSummary(goal) {
  if (!goal?.reminderEnabled) return 'Reminders off'
  const labels = DAY_OPTIONS.filter((d) => goal.reminderDays?.includes(d.value)).map((d) => d.label)
  const days = labels.length === 7 ? 'Every day' : labels.join(', ')
  return `${days} at ${goal.reminderTime}${goal.reminderEmail ? ' · email' : ''}`
}

/** One-line status under a goal's progress bar. */
export function goalHint(goal) {
  if (goal?.metric === 'ACTIVITIES' && !goal.targetValue) return 'No activities grouped yet'
  switch (goal?.status) {
    case 'COMPLETED':
      return 'Goal achieved - great work!'
    case 'UPCOMING':
      return `Starts ${dayMonth.format(parseISODate(goal.weekStart))}`
    case 'MISSED':
      return `Missed by ${goal.remaining} ${goal.unit}`
    default: {
      const days = goal?.daysLeft === 1 ? 'last day' : `${goal?.daysLeft} days left`
      return `${goal?.remaining} ${goal?.unit} to go · ${days}`
    }
  }
}

/** Browser timezone, sent with each goal so reminders fire at the user's local time. */
export function browserTimeZone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || ''
  } catch {
    return ''
  }
}
