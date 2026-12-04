import { CURRENCIES } from '../constants/categories'
export const toNum = (v) => { const n = Number(v); return Number.isFinite(n) ? n : 0 }
export const round2 = (n) => Math.round((toNum(n) + Number.EPSILON) * 100) / 100

export function formatMoney(amount, currency = 'BDT', hidden = false) {
  const sym = CURRENCIES[currency] || '৳'
  if (hidden) return `${sym}••••`
  const n = round2(amount)
  const body = new Intl.NumberFormat('bn-BD', { minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(Math.abs(n))
  return `${n < 0 ? '-' : ''}${sym}${body}`
}
export const initials = (name = '?') => (name || '?').trim().charAt(0).toUpperCase() || '?'
export const sum = (arr, fn = (x) => x) => round2(arr.reduce((a, x) => a + toNum(fn(x)), 0))
export const percent = (part, whole) => (whole > 0 ? Math.min(999, Math.round((part / whole) * 100)) : 0)
