import { round2, sum, toNum } from './format'
import { inRange, daysBetween, parseDate, toDateStr, monthKey } from './dates'

export const isActive = (t) => t.status !== 'deleted'
export const activeOnly = (list = []) => list.filter(isActive)
export const byType = (list, type) => list.filter((t) => t.type === type)

export function totalsOf(list) {
  const income = sum(byType(list, 'income'), (t) => t.amount)
  const expense = sum(byType(list, 'expense'), (t) => t.amount)
  return { income, expense, net: round2(income - expense) }
}
export const filterRange = (list, range) => list.filter((t) => inRange(t.date, range))

export function categoryBreakdown(list, type = 'expense') {
  const map = {}
  byType(list, type).forEach((t) => {
    const k = t.categoryName || 'অন্যান্য'
    map[k] = round2((map[k] || 0) + toNum(t.amount))
  })
  return Object.entries(map).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value)
}

// Series for income vs expense chart: daily when range <= 62 days, otherwise monthly.
export function incomeExpenseSeries(list, range) {
  const span = range.from.startsWith('0000') ? 999 : daysBetween(range.from, range.to)
  const monthly = span > 62
  const map = {}
  list.forEach((t) => {
    if (!t.date) return
    const k = monthly ? monthKey(t.date) : t.date.slice(5)
    map[k] ||= { key: k, আয়: 0, ব্যয়: 0, sort: monthly ? k : t.date }
    map[k][t.type === 'income' ? 'আয়' : 'ব্যয়'] = round2(map[k][t.type === 'income' ? 'আয়' : 'ব্যয়'] + toNum(t.amount))
  })
  return Object.values(map).sort((a, b) => a.sort.localeCompare(b.sort)).slice(-31)
}

// Current spendable balance: all-time income - expense - money moved into savings goals.
export function currentBalance(allActive, savingsTotal = 0) {
  const t = totalsOf(allActive)
  return round2(t.income - t.expense - savingsTotal)
}

export function debtView(debt, payments = []) {
  const paid = sum(payments.filter((p) => p.debtId === debt.id), (p) => p.amount)
  const remaining = round2(toNum(debt.totalAmount) - paid)
  return { ...debt, paid, remaining, status: remaining <= 0 ? 'settled' : paid > 0 ? 'partial' : 'unpaid' }
}
export const debtTotals = (views) => ({
  receivable: sum(views.filter((d) => d.type === 'receivable'), (d) => Math.max(0, d.remaining)),
  payable: sum(views.filter((d) => d.type === 'payable'), (d) => Math.max(0, d.remaining)),
})
export const goalSaved = (g) => round2((g.entries || []).reduce((a, e) => a + toNum(e.amount), 0))
export const savingsTotal = (goals = []) => round2(goals.filter((g) => g.status !== 'archived').reduce((a, g) => a + goalSaved(g), 0))

export function weekdayLabel(dateStr) { return toDateStr(parseDate(dateStr)) }
