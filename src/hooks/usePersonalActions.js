import { useCallback } from 'react'
import { addPersonalTransaction, updatePersonalTransaction, trashPersonalTransaction, restorePersonalTransaction } from '../services/transactions/personalService'
import { checkBudgetAlerts } from '../services/planning/planningService'
import { monthKey } from '../utils/dates'
import { isActive } from '../utils/finance'

// Shared by Home and Personal pages. Budget alerts run after a successful expense.
export function usePersonalActions({ uid, profile, transactions, budgets }) {
  const add = useCallback(async (payload, key) => {
    const id = await addPersonalTransaction(uid, payload, key)
    if (payload.type === 'expense') {
      const expenses = (transactions || []).filter((t) => isActive(t) && t.type === 'expense')
      checkBudgetAlerts(uid, profile?.notificationPrefs, budgets || [], [...expenses, { ...payload, id }], monthKey(payload.date)).catch(() => {})
    }
    return id
  }, [uid, profile, transactions, budgets])
  const edit = useCallback((t, payload) => updatePersonalTransaction(uid, t.id, payload), [uid])
  const trash = useCallback((t) => trashPersonalTransaction(uid, t), [uid])
  const restore = useCallback((t) => restorePersonalTransaction(uid, t), [uid])
  return { add, edit, trash, restore }
}
