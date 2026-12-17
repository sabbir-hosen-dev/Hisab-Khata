import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'

// Single modal/bottom-sheet used everywhere (forms, pickers, confirmations). Escape closes only the top-most one.
const stack = []
let locks = 0
export default function Modal({ title, onClose, children, wide = false, footer, hideClose = false }) {
  const id = useRef(Symbol('modal'))
  const closeRef = useRef(onClose)
  closeRef.current = onClose
  useEffect(() => {
    const me = id.current
    stack.push(me)
    if (locks++ === 0) document.body.style.overflow = 'hidden'
    const onKey = (e) => { if (e.key === 'Escape' && stack[stack.length - 1] === me) closeRef.current?.() }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      stack.splice(stack.indexOf(me), 1)
      if (--locks === 0) document.body.style.overflow = ''
    }
  }, [])
  return createPortal(
    <div className="no-print fixed inset-0 z-[60] flex items-end justify-center bg-black/50 sm:items-center" onMouseDown={() => closeRef.current?.()} role="dialog" aria-modal="true" aria-label={title}>
      <div className={`sheet-in flex max-h-[92vh] w-full flex-col rounded-t-2xl bg-white shadow-xl dark:bg-gray-900 sm:rounded-2xl ${wide ? 'sm:max-w-2xl' : 'sm:max-w-md'}`} onMouseDown={(e) => e.stopPropagation()}>
        <div className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-gray-300 dark:bg-gray-700 sm:hidden" />
        <div className="flex shrink-0 items-center justify-between border-b border-gray-100 px-4 py-3 dark:border-gray-800">
          <h3 className="text-base font-bold">{title}</h3>
          {!hideClose && <button type="button" onClick={() => closeRef.current?.()} className="rounded-full p-1.5 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800" aria-label="বন্ধ করুন"><X className="h-5 w-5" /></button>}
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4">{children}</div>
        {footer ? <div className="shrink-0 border-t border-gray-100 p-3 dark:border-gray-800" style={{ paddingBottom: 'calc(var(--safe-b) + 12px)' }}>{footer}</div> : <div className="shrink-0" style={{ height: 'var(--safe-b)' }} />}
      </div>
    </div>,
    document.body,
  )
}

export function ConfirmModal({ title, message, children, confirmText = 'নিশ্চিত করুন', cancelText = 'বাতিল', danger = false, busy = false, disabled = false, onConfirm, onClose }) {
  return (
    <Modal title={title} onClose={busy ? undefined : onClose}>
      {message && <p className="mb-4 text-sm text-gray-600 dark:text-gray-300">{message}</p>}
      {children}
      <div className="mt-4 grid grid-cols-2 gap-2">
        <button type="button" className="btn btn-ghost" onClick={onClose} disabled={busy}>{cancelText}</button>
        <button type="button" className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`} onClick={onConfirm} disabled={busy || disabled}>{busy ? 'অপেক্ষা করুন…' : confirmText}</button>
      </div>
    </Modal>
  )
}
