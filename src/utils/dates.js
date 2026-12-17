// Dates are plain 'YYYY-MM-DD' strings (no time-zone surprises). Display format comes from user settings.
const cfg = { dateFormat: 'DD/MM/YYYY', timeFormat: '12h', timeZone: 'Asia/Dhaka', firstDay: 6, numberFormat: 'bn' }
export const setDateConfig = (c) => Object.assign(cfg, c)
export const getDateConfig = () => cfg
const pad = (n) => String(n).padStart(2, '0')
export const toDateStr = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const toTimeStr = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`
export const todayStr = () => toDateStr(new Date())
export const nowTimeStr = () => toTimeStr(new Date())
export const isValidDateStr = (s) => { if (!/^\d{4}-\d{2}-\d{2}$/.test(String(s || ''))) return false; const [y, m, d] = String(s).split('-').map(Number); const dt = new Date(y, m - 1, d); return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d }
export const parseDate = (s) => { const parts = String(s || '').slice(0, 10).split('-').map(Number); const [y, m, d] = parts; if (!Number.isFinite(y) || !Number.isFinite(m) || !Number.isFinite(d)) return new Date(NaN); return new Date(y, m - 1, d) }
export const addDays = (s, n) => { const d = parseDate(s); d.setDate(d.getDate() + n); return toDateStr(d) }
export const monthKey = (s) => String(s).slice(0, 7)
export const daysInMonth = (y, m) => new Date(y, m + 1, 0).getDate()
export const daysBetween = (a, b) => Math.round((parseDate(b) - parseDate(a)) / 86400000)
export const digits = (s) => (cfg.numberFormat === 'bn' ? String(s).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[d]) : String(s))

export const PERIODS = [['today', 'আজ'], ['yesterday', 'গতকাল'], ['last7', 'গত ৭ দিন'], ['last30', 'গত ৩০ দিন'], ['month', 'এই মাস'], ['lastMonth', 'গত মাস'], ['last90', 'গত ৩ মাস'], ['year', 'এই বছর'], ['all', 'সব সময়'], ['custom', 'কাস্টম রেঞ্জ']]
export function periodRange(key, custom = {}) {
  const now = new Date()
  const today = toDateStr(now)
  switch (key) {
    case 'today': return { from: today, to: today }
    case 'yesterday': { const y = addDays(today, -1); return { from: y, to: y } }
    case 'last7': return { from: addDays(today, -6), to: today }
    case 'last30': return { from: addDays(today, -29), to: today }
    case 'last90': return { from: addDays(today, -89), to: today }
    case 'week': { const dow = (now.getDay() - cfg.firstDay + 7) % 7; const from = addDays(today, -dow); return { from, to: addDays(from, 6) } }
    case 'month': return { from: `${monthKey(today)}-01`, to: toDateStr(new Date(now.getFullYear(), now.getMonth() + 1, 0)) }
    case 'lastMonth': return { from: toDateStr(new Date(now.getFullYear(), now.getMonth() - 1, 1)), to: toDateStr(new Date(now.getFullYear(), now.getMonth(), 0)) }
    case 'year': return { from: `${now.getFullYear()}-01-01`, to: `${now.getFullYear()}-12-31` }
    case 'custom': return { from: custom.from || '', to: custom.to || '' }
    default: return { from: '', to: '' } // 'all'
  }
}
export const periodLabel = (k) => PERIODS.find(([x]) => x === k)?.[1] || ''
export const inRange = (d, r) => !!d && (!r.from || d >= r.from) && (!r.to || d <= r.to)

export function fmtDate(s) {
  if (!s) return ''
  const [y, m, d] = String(s).slice(0, 10).split('-')
  if (!y || !m || !d) return String(s)
  const out = cfg.dateFormat === 'MM/DD/YYYY' ? `${m}/${d}/${y}` : cfg.dateFormat === 'YYYY-MM-DD' ? `${y}-${m}-${d}` : `${d}/${m}/${y}`
  return digits(out)
}
export function fmtTime(hhmm) {
  if (!hhmm) return ''
  const [h, m] = String(hhmm).split(':').map(Number)
  if (!Number.isFinite(h) || !Number.isFinite(m) || h < 0 || h > 23 || m < 0 || m > 59) return String(hhmm)
  if (cfg.timeFormat === '24h') return digits(`${pad(h)}:${pad(m)}`)
  return digits(`${h % 12 || 12}:${pad(m)} ${h >= 12 ? 'PM' : 'AM'}`)
}
export function fmtDateTime(ts) {
  if (!ts) return ''
  const d = ts?.toDate ? ts.toDate() : new Date(ts)
  if (Number.isNaN(d.getTime())) return ''
  let parts
  try { parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: cfg.timeZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(d).map((p) => [p.type, p.value])) } catch { parts = { year: d.getFullYear(), month: pad(d.getMonth() + 1), day: pad(d.getDate()), hour: pad(d.getHours()), minute: pad(d.getMinutes()) } }
  return `${fmtDate(`${parts.year}-${parts.month}-${parts.day}`)} ${fmtTime(`${parts.hour}:${parts.minute}`)}`
}
export const tsMs = (ts) => (!ts ? 0 : ts.toMillis ? ts.toMillis() : new Date(ts).getTime() || 0)
export const weekdayShort = (s) => ['রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহঃ', 'শুক্র', 'শনি'][parseDate(s).getDay()]
