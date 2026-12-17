import { useCallback } from 'react'
import { useApp } from '../contexts/AppContext'
import { formatMoney } from '../utils/format'
// money(n) -> "৳১,২০০"; money(n, true) masks it. Re-renders when currency/decimals/number format change.
export function useMoney() {
  const { settings } = useApp()
  const { currencySymbol, numberFormat } = settings.region
  const { decimals } = settings.financial
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useCallback((n, hidden = false) => formatMoney(n, hidden), [currencySymbol, numberFormat, decimals])
}
export function useHideBalance() {
  const { settings, update } = useApp()
  return [settings.financial.hideBalance, () => update({ financial: { hideBalance: !settings.financial.hideBalance } }, { silent: true })]
}
