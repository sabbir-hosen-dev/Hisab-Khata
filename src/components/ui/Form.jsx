export function Field({ label, error, hint, children }) {
  return (
    <label className="mb-3 block">
      {label && <span className="mb-1 block text-xs font-medium text-gray-600 dark:text-gray-400">{label}</span>}
      {children}
      {hint && !error && <span className="mt-1 block text-[11px] text-gray-400">{hint}</span>}
      {error && <span className="mt-1 block text-xs text-rose-500">{error}</span>}
    </label>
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
