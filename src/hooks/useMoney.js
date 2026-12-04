import { useCallback } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { formatMoney } from '../utils/format'
// money(n) formats with the user's preferred currency; money(n, true) masks the value.
export function useMoney() {
  const { profile } = useAuth()
  const currency = profile?.preferredCurrency || 'BDT'
  return useCallback((n, hidden = false) => formatMoney(n, currency, hidden), [currency])
}
