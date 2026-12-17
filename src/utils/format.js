import { digits } from './dates'
// Display-only formatting. Changing currency NEVER converts stored amounts.
const cfg = { symbol: '৳', currency: 'BDT', decimals: 2, numberFormat: 'bn' }
export const setMoneyConfig = (c) => Object.assign(cfg, c)
export const getMoneyConfig = () => cfg
export const toNum = (v) => { const n = Number(v); return Number.isFinite(n) ? n : 0 }
export const round2 = (n) => Math.round((toNum(n) + Number.EPSILON) * 100) / 100
export function formatMoney(amount, hidden = false) {
  const rawSym = String(cfg.symbol || '৳').trim()
  const sym = rawSym.length > 1 ? `${rawSym} ` : rawSym
  if (hidden) return `${sym}••••`
  const n = round2(amount)
  const locale = cfg.numberFormat === 'bn' ? 'bn-BD' : 'en-US'
  const body = new Intl.NumberFormat(locale, { minimumFractionDigits: 0, maximumFractionDigits: cfg.decimals }).format(Math.abs(n))
  return `${n < 0 ? '-' : ''}${sym}${body}`
}
export const formatNumber = (n) => {
  const locale = cfg.numberFormat === 'bn' ? 'bn-BD' : 'en-US'
  return digits(new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(toNum(n)))
}
export const initials = (name = '?') => (name || '?').trim().charAt(0).toUpperCase() || '?'
export const percent = (part, whole) => (whole > 0 ? Math.min(999, Math.round((part / whole) * 100)) : 0)
export const sum = (arr, fn = (x) => x) => round2(arr.reduce((a, x) => a + toNum(fn(x)), 0))
export const newKey = (prefix = 'k') => `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`
