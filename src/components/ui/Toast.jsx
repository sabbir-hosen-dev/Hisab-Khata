import { Toaster } from 'sonner'
import { useApp } from '../../contexts/AppContext'

export function AppToaster() {
  const { resolvedTheme } = useApp()
  return <Toaster position="top-center" richColors closeButton duration={3500} theme={resolvedTheme} offset="calc(var(--safe-t) + 12px)" visibleToasts={3} toastOptions={{ style: { fontFamily: 'inherit', borderRadius: '14px' } }} />
}
