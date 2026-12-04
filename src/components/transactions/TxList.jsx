import { useMemo, useState } from 'react'
import { ArrowDownLeft, ArrowUpRight } from 'lucide-react'
import CategoryIcon from '../ui/CategoryIcon'
import { Empty } from '../ui/Feedback'
import { useMoney } from '../../hooks/useMoney'
import { fmtDate } from '../../utils/dates'

export function TxItem({ t, icon, onClick, muted }) {
  const money = useMoney()
  const inc = t.type === 'income'
  return (
    <button type="button" onClick={onClick} className={`flex w-full items-center gap-3 px-3.5 py-3 text-left transition hover:bg-gray-50 dark:hover:bg-gray-800/40 ${muted ? 'opacity-60' : ''}`}>
      <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${inc ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30' : 'bg-rose-100 text-rose-700 dark:bg-rose-900/30'}`}>
        {icon ? <CategoryIcon name={icon} /> : inc ? <ArrowDownLeft className="h-4 w-4" /> : <ArrowUpRight className="h-4 w-4" />}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold">{t.description || t.categoryName}</p>
        <p className="truncate text-[11px] text-gray-500">{t.categoryName} • {fmtDate(t.date)}{t.paymentMethod ? ` • ${t.paymentMethod}` : ''}</p>
      </div>
      <span className={`shrink-0 text-sm font-bold ${inc ? 'text-brand-600' : 'text-rose-600'}`}>{inc ? '+' : '-'}{money(t.amount)}</span>
    </button>
  )
}

// Client-side pagination ("load more") keeps long histories fast.
export default function TxList({ items, categories, onSelect, pageSize = 25, emptyText = 'কোনো লেনদেন পাওয়া যায়নি।' }) {
  const [shown, setShown] = useState(pageSize)
  const icons = useMemo(() => Object.fromEntries([...(categories?.expense || []), ...(categories?.income || [])].map((c) => [c.id, c.icon])), [categories])
  if (!items.length) return <Empty text={emptyText} />
  return (
    <div>
      <div className="card divide-y divide-gray-100 overflow-hidden dark:divide-gray-800">
        {items.slice(0, shown).map((t) => <TxItem key={t.id} t={t} icon={icons[t.category]} onClick={() => onSelect(t)} muted={t.status === 'deleted'} />)}
      </div>
      {items.length > shown && <button type="button" className="btn btn-ghost mt-3 w-full" onClick={() => setShown((s) => s + pageSize)}>আরও দেখুন ({items.length - shown})</button>}
    </div>
  )
}
