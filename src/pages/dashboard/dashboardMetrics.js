import { addDays, toISODate } from '../goals/goalUtils.js'

const categoryColors = ['#6366f1', '#0d9488', '#d97706', '#db2777', '#0284c7', '#9333ea']

export function summarizeActivities(activities, days, today) {
  const end = toISODate(today)
  const all = days === 'all'
  let start = all ? end : addDays(end, 1 - days)
  if (all) {
    for (const activity of activities) {
      const timestamp = activity.status === 'COMPLETED' ? (activity.ended ?? activity.started) : activity.started
      if (timestamp == null) continue
      const date = new Date(timestamp)
      if (!Number.isNaN(date.getTime()) && date <= today) {
        const day = toISODate(date)
        if (day < start) start = day
      }
    }
  }
  const dailyCounts = new Map()
  for (let day = start; day <= end; day = addDays(day, 1)) dailyCounts.set(day, 0)
  const categoryCounts = new Map()
  let completed = 0
  let inProgress = 0
  let incomplete = 0
  let minutes = 0
  let calories = 0

  for (const activity of activities) {
    if (activity.status === 'TODO') incomplete += 1
    if (activity.status === 'IN_PROGRESS') inProgress += 1
    if (activity.status !== 'COMPLETED') continue

    // Older completed records may only have a start date. Goals use the same fallback.
    const timestamp = activity.ended ?? activity.started
    if (timestamp == null) continue
    const date = new Date(timestamp)
    if (Number.isNaN(date.getTime()) || date > today) continue
    const day = toISODate(date)
    if (!dailyCounts.has(day)) continue

    const category = activity.activityType?.name?.trim() || 'Uncategorized'
    dailyCounts.set(day, dailyCounts.get(day) + 1)
    categoryCounts.set(category, (categoryCounts.get(category) ?? 0) + 1)
    completed += 1
    minutes += Number(activity.duration) || 0
    calories += Number(activity.calories) || 0
  }

  const daily = Array.from(dailyCounts, ([day, count]) => ({ day, count }))
  const categories = [...categoryCounts]
    .sort(([nameA, countA], [nameB, countB]) => countB - countA || nameA.localeCompare(nameB))
    .map(([name, count], index) => ({ name, count, color: categoryColors[index % categoryColors.length] }))

  return {
    start, end, completed, inProgress, incomplete, minutes, calories,
    activeDays: daily.filter(day => day.count > 0).length,
    daily, categories
  }
}
