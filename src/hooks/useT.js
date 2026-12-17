import { useCallback } from 'react'
import { useApp } from '../contexts/AppContext'
import { t as translate } from '../i18n'
export function useT() {
  const { settings } = useApp()
  const lang = settings.region.language
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useCallback((k) => translate(k), [lang])
}
