import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react'
import { CheckCircle2, XCircle } from 'lucide-react'

const ToastContext = createContext(null)
export const useToast = () => useContext(ToastContext)

export function ToastProvider({ children }) {
  const [items, setItems] = useState([])
  const seq = useRef(0)
  const push = useCallback((message, kind) => {
    const id = ++seq.current
    setItems((l) => [...l.slice(-2), { id, message, kind }])
    setTimeout(() => setItems((l) => l.filter((t) => t.id !== id)), 3500)
  }, [])
  const api = useMemo(() => ({ success: (m) => push(m, 'success'), error: (m) => push(m, 'error') }), [push])
  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="fixed inset-x-0 z-[70] flex flex-col items-center gap-2 px-4 pointer-events-none" style={{ top: 'calc(var(--safe-t) + 12px)' }} aria-live="polite">
        {items.map((t) => (
          <div key={t.id} className={`sheet-in pointer-events-auto flex max-w-md items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium text-white shadow-lg ${t.kind === 'error' ? 'bg-rose-600' : 'bg-brand-600'}`}>
            {t.kind === 'error' ? <XCircle className="h-4 w-4 shrink-0" /> : <CheckCircle2 className="h-4 w-4 shrink-0" />}
            <span>{t.message}</span>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}
