import { useMemo } from 'react'
import { useQuery } from '../lib/query'
import { api } from '../services/api'
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from '../constants/categories'

export const useAccounts = () => useQuery(['acc'], () => api.get('/accounts'))
export function useAccountOptions(includeArchived = false) {
  const q = useAccounts()
  const items = (q.data?.items || []).filter((a) => includeArchived || !a.isArchived)
  const options = useMemo(() => items.map((a) => ({ value: a._id, label: a.name, hint: `ব্যালেন্স: ${a.currentBalance}` })), [q.data, includeArchived]) // eslint-disable-line react-hooks/exhaustive-deps
  return { ...q, items, options }
}
export const categoryOptions = (type) => (type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES).map((c) => ({ value: c.id, label: c.name, group: c.group }))
export const catIcon = (id) => [...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES].find((c) => c.id === id)?.icon
