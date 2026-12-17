import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight } from 'lucide-react'
import CategoryIcon from '../ui/CategoryIcon'
import { useMoney } from '../../hooks/useMoney'
import { catIcon } from '../../hooks/useData'
import { fmtDate, fmtTime, weekdayShort } from '../../utils/dates'

export function TxItem({ t, onClick, accountName }) {
  const money = useMoney()
  const inc = t.type === 'income'
  const tr = t.type === 'transfer'
  const icon = catIcon(t.categoryId)
  return (
    <button type="button" onClick={onClick} className={`flex w-full items-center gap-3 px-3.5 py-3 text-start transition hover:bg-gray-50 dark:hover:bg-gray-800/40 ${t.status === 'deleted' ? 'opacity-60' : ''}`}>
      <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${tr ? 'bg-sky-100 text-sky-700 dark:bg-sky-900/30' : inc ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30' : 'bg-rose-100 text-rose-700 dark:bg-rose-900/30'}`}>
        {tr ? <ArrowLeftRight className="h-4 w-4" /> : icon ? <CategoryIcon name={icon} /> : inc ? <ArrowDownLeft className="h-4 w-4" /> : <ArrowUpRight className="h-4 w-4" />}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold">{t.description || t.categoryName}</p>
        <p className="truncate text-[11px] text-gray-500">{t.categoryName}{accountName ? ` • ${accountName}` : ''} • {fmtTime(t.time)}{t.paymentMethod && !tr ? ` • ${t.paymentMethod}` : ''}</p>
      </div>
      <span className={`shrink-0 text-sm font-bold ${tr ? 'text-sky-600' : inc ? 'text-brand-600' : 'text-rose-600'}`}>{tr ? '' : inc ? '+' : '-'}{money(t.amount)}</span>
    </button>
  )
}

// Groups rows by date with a daily total header.
export default function TxList({ items, onSelect, accounts = {} }) {
  const money = useMoney()
  const days = []
  items.forEach((t) => { let d = days[days.length - 1]; if (!d || d.date !== t.date) { d = { date: t.date, rows: [] }; days.push(d) } d.rows.push(t) })
  return (
    <div className="space-y-3">
      {days.map((d) => {
        const net = d.rows.reduce((s, t) => s + (t.type === 'income' ? t.amount : t.type === 'expense' ? -t.amount : 0), 0)
        return (
          <div key={d.date}>
            <div className="mb-1 flex items-center justify-between px-1 text-[11px] font-semibold text-gray-500"><span>{weekdayShort(d.date)}, {fmtDate(d.date)}</span><span className={net >= 0 ? 'text-brand-600' : 'text-rose-600'}>{money(net)}</span></div>
            <div className="card divide-y divide-gray-100 overflow-hidden dark:divide-gray-800">{d.rows.map((t) => <TxItem key={t._id} t={t} accountName={accounts[t.accountId]} onClick={() => onSelect(t)} />)}</div>
          </div>
        )
      })}
    </div>
  )
}
