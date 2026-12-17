import { AlertTriangle, Inbox } from 'lucide-react'
import { errMsg } from '../../services/api'

export const Skeleton = ({ rows = 3, h = 'h-16' }) => (
  <div className="animate-pulse space-y-2.5" aria-busy="true">{Array.from({ length: rows }, (_, i) => <div key={i} className={`${h} rounded-2xl bg-gray-200 dark:bg-gray-800`} />)}</div>
)
export const Empty = ({ text, action, icon: Icon = Inbox }) => (
  <div className="card p-8 text-center text-sm text-gray-500"><Icon className="mx-auto mb-2 h-7 w-7 text-gray-400" />{text}{action && <div className="mt-3">{action}</div>}</div>
)
export const ErrorState = ({ error, onRetry }) => (
  <div className="card p-8 text-center text-sm">
    <AlertTriangle className="mx-auto mb-2 h-7 w-7 text-amber-500" />
    <p className="mb-3 text-gray-600 dark:text-gray-300">{errMsg(error)}</p>
    {onRetry && <button type="button" className="btn btn-primary" onClick={onRetry}>আবার চেষ্টা করুন</button>}
  </div>
)
export const Badge = ({ tone = 'gray', children }) => {
  const tones = { gray: 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300', green: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300', red: 'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-300', amber: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300', blue: 'bg-sky-100 text-sky-700 dark:bg-sky-900/30 dark:text-sky-300' }
  return <span className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${tones[tone]}`}>{children}</span>
}
export const ProgressBar = ({ pct, tone }) => {
  const color = tone === 'danger' ? 'bg-rose-600' : tone === 'warn' ? 'bg-amber-500' : 'bg-brand-600'
  return <div className="h-2 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800"><div className={`h-full rounded-full transition-all ${color}`} style={{ width: `${Math.max(0, Math.min(100, pct))}%` }} /></div>
}
export const Section = ({ title, action, children }) => (
  <section className="mb-5"><div className="mb-2 flex items-center justify-between"><h2 className="text-sm font-bold">{title}</h2>{action}</div>{children}</section>
)
export const PageHeader = ({ title, desc, action }) => (
  <div className="mb-4 flex items-start justify-between gap-3"><div className="min-w-0"><h2 className="text-lg font-bold">{title}</h2>{desc && <p className="text-xs text-gray-500">{desc}</p>}</div>{action}</div>
)
