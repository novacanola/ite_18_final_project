export const formatDate = (value?: string | null) =>
  value ? new Date(value.slice(0, 10) + 'T00:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }) : '—'

export const formatPeso = (n: number | string | null) => (n === null ? 'Not billed yet' : '₱' + Number(n).toLocaleString('en-US'))

export const initials = (name: string) => name.split(' ').map(w => w[0]).join('')

export const daysBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000)

const TONES: Record<string, string> = {
  Good: 'ok', Fair: 'warn', Poor: 'bad', Passed: 'ok', 'Requires Maintenance': 'warn', Failed: 'bad',
  Available: 'ok', 'In Use': 'info', 'Under Maintenance': 'warn', 'Out of Service': 'bad',
  Overdue: 'bad', Scheduled: 'info', 'In Progress': 'warn', Completed: 'ok', Active: 'ok', Inactive: 'gray'
}
export const toneOf = (label: string) => TONES[label] ?? 'gray'

export const STATUS_COLORS: Record<string, string> = {
  Available: '#7E8347', 'In Use': '#543827', 'Under Maintenance': '#C28A2C', 'Out of Service': '#9D5032'
}

// true when an ISO date (or timestamp) falls inside the chosen range; an empty end means "no limit"
export const inRange = (value: string, from: string, to: string) => {
  const day = value.slice(0, 10)
  return (!from || day >= from) && (!to || day <= to)
}
