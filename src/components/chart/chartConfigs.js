import { parseISODate } from '../../pages/goals/goalUtils.js'

const dayLabel = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' })
const base = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: { legend: { display: false } }
}

export function trendConfig(daily, { color, fill, text, grid }) {
  return {
    type: 'line',
    data: {
      labels: daily.map(({ day }) => dayLabel.format(parseISODate(day))),
      datasets: [{
        label: 'Completed activities',
        data: daily.map(({ count }) => count),
        backgroundColor: fill,
        borderColor: color,
        pointBackgroundColor: color,
        borderWidth: 2,
        pointRadius: daily.length > 7 ? 2 : 4,
        pointHoverRadius: 5,
        fill: 'origin',
        tension: 0.25
      }]
    },
    options: {
      ...base,
      interaction: { intersect: false, mode: 'index' },
      scales: {
        x: { grid: { display: false }, ticks: { color: text, maxRotation: 0, maxTicksLimit: 7 } },
        y: { beginAtZero: true, suggestedMax: 1, grid: { color: grid }, ticks: { color: text, precision: 0 } }
      }
    }
  }
}

export function categoryConfig(categories) {
  return {
    type: 'doughnut',
    data: {
      labels: categories.map(({ name }) => name),
      datasets: [{
        data: categories.map(({ count }) => count),
        backgroundColor: categories.map(({ color }) => color),
        borderWidth: 0
      }]
    },
    options: { ...base, cutout: '75%' }
  }
}

export function goalTypeConfig(groups, { color, text, grid }) {
  return {
    type: 'bar',
    data: {
      labels: groups.map(group => `${group.label} (${group.total})`),
      datasets: [{
        label: 'Average progress (%)',
        data: groups.map(group => group.average),
        backgroundColor: color,
        borderRadius: 5,
        maxBarThickness: 22
      }]
    },
    options: {
      ...base,
      indexAxis: 'y',
      scales: {
        x: { min: 0, max: 100, grid: { color: grid }, ticks: { color: text, stepSize: 25 } },
        y: { grid: { display: false }, ticks: { color: text } }
      }
    }
  }
}
