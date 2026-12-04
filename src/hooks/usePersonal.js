import { useMemo } from 'react'
import { collection, query, where } from 'firebase/firestore'
import { db } from '../config/firebase'
import { useSnapshot } from './useSnapshot'
import { debtView } from '../utils/finance'
import { CUSTOM_ICON_NAMES, EXPENSE_CATEGORIES, INCOME_CATEGORIES } from '../constants/categories'

const mine = (name, uid) => () => (uid ? query(collection(db, name), where('userId', '==', uid)) : null)
const sortTx = (a, b) => `${b.date}${b.time || ''}`.localeCompare(`${a.date}${a.time || ''}`)

export function usePersonalTransactions(uid) {
  const r = useSnapshot(mine('personalTransactions', uid), [uid])
  const data = useMemo(() => (r.data ? [...r.data].sort(sortTx) : null), [r.data])
  return { ...r, data }
}
export function useDebts(uid) {
  const d = useSnapshot(mine('debts', uid), [uid])
  const p = useSnapshot(mine('debtPayments', uid), [uid])
  const views = useMemo(() => (d.data ? d.data.map((x) => debtView(x, p.data || [])).sort((a, b) => String(b.issueDate).localeCompare(String(a.issueDate))) : null), [d.data, p.data])
  const payments = useMemo(() => [...(p.data || [])].sort((a, b) => String(b.date).localeCompare(String(a.date))), [p.data])
  return { data: views, payments, loading: d.loading || p.loading, error: d.error || p.error, retry: () => { d.retry(); p.retry() } }
}
export const useBudgets = (uid) => useSnapshot(mine('budgets', uid), [uid])
export const useGoals = (uid) => useSnapshot(mine('savingsGoals', uid), [uid])
export const useRecurring = (uid) => useSnapshot(mine('recurringTransactions', uid), [uid])
export function useCategories(uid) {
  const r = useSnapshot(mine('categories', uid), [uid])
  const custom = r.data || []
  const expense = useMemo(() => [...EXPENSE_CATEGORIES, ...custom.filter((c) => c.type === 'expense').map((c) => ({ id: c.id, name: c.name, icon: CUSTOM_ICON_NAMES.includes(c.icon) ? c.icon : 'Tag', group: 'নিজের ক্যাটাগরি', custom: true }))], [custom])
  const income = useMemo(() => [...INCOME_CATEGORIES, ...custom.filter((c) => c.type === 'income').map((c) => ({ id: c.id, name: c.name, icon: CUSTOM_ICON_NAMES.includes(c.icon) ? c.icon : 'Tag', group: 'নিজের ক্যাটাগরি', custom: true }))], [custom])
  return { expense, income, custom, loading: r.loading }
}
