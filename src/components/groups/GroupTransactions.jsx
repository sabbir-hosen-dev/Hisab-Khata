import { useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import { Chips } from '../ui/Form'
import CustomSelect from '../ui/CustomSelect'
import { Badge, Empty, ErrorState, Skeleton } from '../ui/Feedback'
import { useQuery } from '../../lib/query'
import { api } from '../../services/api'
import { useDebounce } from '../../hooks/useDebounce'
import { useMoney } from '../../hooks/useMoney'
import { PERIODS, fmtDate, periodRange } from '../../utils/dates'
import { TYPE_LABEL } from './GroupTxForm'

const TYPES = [['', 'সব'], ['deposit', 'জমা'], ['withdrawal', 'উত্তোলন'], ['expense', 'খরচ'], ['refund', 'রিফান্ড'], ['settlement', 'Settlement'], ['adjustment', 'Adjustment']]
export default function GroupTransactions({ group, members, nameOf, onSelect }) {
  const money = useMoney()
  const [type, setType] = useState('')
  const [q, setQ] = useState('')
  const [memberId, setMemberId] = useState('')
  const [period, setPeriod] = useState('all')
  const [custom, setCustom] = useState({ from: '', to: '' })
  const [sort, setSort] = useState('new')
  const [voided, setVoided] = useState(false)
  const [limit, setLimit] = useState(25)
  const search = useDebounce(q.trim(), 300)
  const r = periodRange(period, custom)
  const params = useMemo(() => ({ type: type || undefined, q: search || undefined, memberId: memberId || undefined, from: r.from || undefined, to: r.to || undefined, sort, status: voided ? 'voided' : 'active', limit }), [type, search, memberId, r.from, r.to, sort, voided, limit])
  const res = useQuery(['group', 'tx', group._id, params], () => api.get(`/groups/${group._id}/transactions`, params))
  const items = res.data?.items || []
  return (
    <div className="space-y-3">
      <Chips options={TYPES} value={type} onChange={(v) => { setType(v); setLimit(25) }} />
      <div className="relative"><Search className="absolute start-3.5 top-3 h-4 w-4 text-gray-400" /><input className="input ps-10" value={q} onChange={(e) => { setQ(e.target.value); setLimit(25) }} placeholder="বিবরণ বা পরিমাণ দিয়ে খুঁজুন" /></div>
      <div className="grid grid-cols-2 gap-2">
        <CustomSelect value={memberId} clearable allLabel="সব সদস্য" placeholder="সব সদস্য" options={members.map((m) => ({ value: m.userId, label: m.name }))} onChange={(v) => { setMemberId(v); setLimit(25) }} title="সদস্য" />
        <CustomSelect value={period} options={PERIODS.map(([v, l]) => ({ value: v, label: l }))} onChange={(v) => { setPeriod(v); setLimit(25) }} title="সময়কাল" />
      </div>
      {period === 'custom' && <div className="grid grid-cols-2 gap-2"><input type="date" className="input" value={custom.from} onChange={(e) => setCustom({ ...custom, from: e.target.value })} /><input type="date" className="input" value={custom.to} onChange={(e) => setCustom({ ...custom, to: e.target.value })} /></div>}
      <div className="grid grid-cols-2 gap-2">
        <CustomSelect value={sort} options={[['new', 'নতুন আগে'], ['old', 'পুরোনো আগে'], ['high', 'বেশি টাকা'], ['low', 'কম টাকা']].map(([v, l]) => ({ value: v, label: l }))} onChange={setSort} title="সাজান" />
        <label className="flex items-center justify-center gap-2 rounded-xl border border-gray-200 text-xs dark:border-gray-700"><input type="checkbox" className="accent-emerald-600" checked={voided} onChange={(e) => { setVoided(e.target.checked); setLimit(25) }} />বাতিল দেখুন</label>
      </div>
      {res.error && !res.data ? <ErrorState error={res.error} onRetry={res.refetch} /> : res.loading ? <Skeleton rows={4} /> : items.length === 0 ? <Empty text="কোনো লেনদেন পাওয়া যায়নি।" /> : (
        <div className="card divide-y divide-gray-100 overflow-hidden dark:divide-gray-800">
          {items.map((t) => {
            const inflow = ['deposit', 'refund'].includes(t.type)
            return (
              <button key={t._id} type="button" onClick={() => onSelect(t)} className="flex w-full items-center justify-between gap-3 px-3.5 py-3 text-start hover:bg-gray-50 dark:hover:bg-gray-800/40">
                <div className="min-w-0"><p className="truncate text-sm font-semibold">{t.title || t.description || TYPE_LABEL[t.type]}</p><p className="truncate text-[11px] text-gray-500">{TYPE_LABEL[t.type]} • {fmtDate(t.transactionDate)} • {nameOf(t.memberId || t.paidBy || t.payerId || t.createdBy)}</p></div>
                <div className="text-end"><b className={inflow ? 'text-brand-600' : t.type === 'settlement' ? 'text-sky-600' : 'text-rose-600'}>{money(t.amount)}</b>{t.status === 'voided' && <div><Badge>বাতিল</Badge></div>}</div>
              </button>
            )
          })}
        </div>
      )}
      {res.data && res.data.total > items.length && <button type="button" className="btn btn-ghost w-full" disabled={res.fetching} onClick={() => setLimit((l) => l + 25)}>আরও দেখুন ({res.data.total - items.length})</button>}
    </div>
  )
}
