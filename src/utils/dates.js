const pad = (n) => String(n).padStart(2, '0')
export const toDateStr = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const toTimeStr = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`
export const todayStr = () => toDateStr(new Date())
export const nowTimeStr = () => toTimeStr(new Date())
export const parseDate = (s) => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1) }
export const addDays = (s, n) => { const d = parseDate(s); d.setDate(d.getDate() + n); return toDateStr(d) }
export const monthKey = (s) => String(s).slice(0, 7)
export const daysInMonth = (y, m) => new Date(y, m + 1, 0).getDate()
export const daysBetween = (a, b) => Math.round((parseDate(b) - parseDate(a)) / 86400000)

export const PERIODS = [
  ['today', 'আজ'], ['yesterday', 'গতকাল'], ['week', 'এই সপ্তাহ'], ['month', 'এই মাস'], ['lastMonth', 'গত মাস'], ['year', 'এই বছর'], ['custom', 'কাস্টম'],
]
// Week starts on Saturday (Bangladesh).
export function periodRange(key, custom = {}) {
  const now = new Date()
  const today = toDateStr(now)
  switch (key) {
    case 'today': return { from: today, to: today }
    case 'yesterday': { const y = addDays(today, -1); return { from: y, to: y } }
    case 'week': { const dow = (now.getDay() + 1) % 7; const from = addDays(today, -dow); return { from, to: addDays(from, 6) } }
    case 'month': return { from: `${monthKey(today)}-01`, to: toDateStr(new Date(now.getFullYear(), now.getMonth() + 1, 0)) }
    case 'lastMonth': return { from: toDateStr(new Date(now.getFullYear(), now.getMonth() - 1, 1)), to: toDateStr(new Date(now.getFullYear(), now.getMonth(), 0)) }
    case 'year': return { from: `${now.getFullYear()}-01-01`, to: `${now.getFullYear()}-12-31` }
    case 'custom': return { from: custom.from || '0000-01-01', to: custom.to || '9999-12-31' }
    default: return { from: '0000-01-01', to: '9999-12-31' }
  }
}
export const inRange = (d, r) => !!d && d >= r.from && d <= r.to
export const previousMonthRange = () => periodRange('lastMonth')

const dateFmt = new Intl.DateTimeFormat('bn-BD', { day: 'numeric', month: 'short', year: 'numeric' })
const dtFmt = new Intl.DateTimeFormat('bn-BD', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' })
export const fmtDate = (s) => (s ? dateFmt.format(parseDate(s)) : '')
export function fmtDateTime(ts) {
  if (!ts) return ''
  const d = ts.toDate ? ts.toDate() : new Date(ts)
  return Number.isNaN(d.getTime()) ? '' : dtFmt.format(d)
}
export const tsMs = (ts) => (!ts ? 0 : ts.toMillis ? ts.toMillis() : new Date(ts).getTime() || 0)

// Next due date. For monthly/yearly the original day-of-month (anchor) is kept (31st -> last day of shorter months).
export function nextDue(dateStr, freq, anchorDay) {
  const d = parseDate(dateStr)
  if (freq === 'daily') { d.setDate(d.getDate() + 1); return toDateStr(d) }
  if (freq === 'weekly') { d.setDate(d.getDate() + 7); return toDateStr(d) }
  const y = freq === 'yearly' ? d.getFullYear() + 1 : d.getFullYear()
  const m = freq === 'yearly' ? d.getMonth() : d.getMonth() + 1
  const first = new Date(y, m, 1)
  return toDateStr(new Date(first.getFullYear(), first.getMonth(), Math.min(anchorDay || d.getDate(), daysInMonth(first.getFullYear(), first.getMonth()))))
}
