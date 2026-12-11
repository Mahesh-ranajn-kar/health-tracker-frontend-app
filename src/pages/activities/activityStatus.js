// Activity workflow: TODO -> IN_PROGRESS -> COMPLETED (the backend stamps the dates).

export const ACTIVITY_STATUS_OPTIONS = [
  { value: 'TODO', label: 'To do', color: 'default' },
  { value: 'IN_PROGRESS', label: 'In progress', color: 'processing' },
  { value: 'COMPLETED', label: 'Completed', color: 'success' }
]

const byValue = Object.fromEntries(ACTIVITY_STATUS_OPTIONS.map((o) => [o.value, o]))

export const statusLabel = (status) => byValue[status]?.label ?? status
export const statusColor = (status) => byValue[status]?.color ?? 'default'

/** Icon (Font Awesome classes) for an activity-log entry. */
export function logIcon(log) {
  if (log.action === 'CREATED') return 'fa-solid fa-plus'
  if (log.toStatus === 'COMPLETED') return 'fa-solid fa-check'
  if (log.toStatus === 'IN_PROGRESS') return 'fa-solid fa-play'
  return 'fa-solid fa-rotate-left'
}

/** Avatar colours (background, foreground) for an activity-log entry, from the app palette. */
export function logColors(log) {
  if (log.toStatus === 'COMPLETED') return { background: '#d1fae5', color: '#059669' }
  if (log.toStatus === 'IN_PROGRESS') return { background: '#ede9fe', color: '#7c3aed' }
  return { background: '#e0e7ff', color: '#4f46e5' }
}
