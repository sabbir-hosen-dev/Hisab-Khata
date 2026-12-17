export function Field({ label, error, hint, children }) {
  return (
    <div className="mb-3">
      {label && <span className="mb-1 block text-xs font-medium text-gray-600 dark:text-gray-400">{label}</span>}
      {children}
      {hint && !error && <span className="mt-1 block text-[11px] text-gray-400">{hint}</span>}
      {error && <span className="mt-1 block text-xs text-rose-500">{error}</span>}
    </div>
  )
}
export const ErrorBox = ({ children }) => (children ? <div className="mb-3 rounded-xl bg-rose-50 p-2.5 text-xs text-rose-600 dark:bg-rose-900/20 dark:text-rose-400" role="alert">{children}</div> : null)
export function Segmented({ options, value, onChange, className = '' }) {
  return (
    <div className={`flex gap-1 rounded-xl bg-gray-100 p-1 dark:bg-gray-800 ${className}`}>
      {options.map(([k, label, tone]) => (
        <button key={k} type="button" onClick={() => onChange(k)} className={`flex-1 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-semibold transition ${value === k ? (tone === 'danger' ? 'bg-rose-600 text-white' : 'bg-brand-600 text-white') : 'text-gray-600 dark:text-gray-400'}`}>{label}</button>
      ))}
    </div>
  )
}
export function Chips({ options, value, onChange }) {
  return (
    <div className="no-print -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
      {options.map(([k, label]) => (
        <button key={k} type="button" onClick={() => onChange(k)} className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${value === k ? 'bg-brand-600 text-white' : 'border border-gray-200 bg-white text-gray-600 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-400'}`}>{label}</button>
      ))}
    </div>
  )
}
export function Toggle({ checked, onChange, disabled = false, label }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} disabled={disabled} onClick={() => onChange(!checked)} className={`relative h-6 w-11 shrink-0 rounded-full transition ${checked ? 'bg-brand-600' : 'bg-gray-300 dark:bg-gray-700'} ${disabled ? 'opacity-50' : ''}`}>
      <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${checked ? 'start-[22px]' : 'start-0.5'}`} />
    </button>
  )
}
// Compact settings row: title + description on the left, control on the right.
export function Row({ title, desc, children, onClick, icon: Icon }) {
  const body = (
    <>
      <div className="flex min-w-0 items-center gap-3">
        {Icon && <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-900/30"><Icon className="h-[18px] w-[18px]" /></span>}
        <div className="min-w-0"><p className="truncate text-sm font-medium">{title}</p>{desc && <p className="text-[11px] leading-snug text-gray-500">{desc}</p>}</div>
      </div>
      {children && <div className="shrink-0">{children}</div>}
    </>
  )
  const cls = 'flex w-full items-center justify-between gap-3 px-4 py-3 text-start'
  return onClick ? <button type="button" onClick={onClick} className={`${cls} hover:bg-gray-50 dark:hover:bg-gray-800/40`}>{body}</button> : <div className={cls}>{body}</div>
}
export const RowGroup = ({ children }) => <div className="card divide-y divide-gray-100 overflow-hidden dark:divide-gray-800">{children}</div>
