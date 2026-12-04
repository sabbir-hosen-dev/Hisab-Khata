import { useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import { Chips } from '../ui/Form'
import { Badge, Empty } from '../ui/Feedback'
import { useMoney } from '../../hooks/useMoney'
import { useDebounce } from '../../hooks/useDebounce'
import { fmtDate } from '../../utils/dates'

const FILTERS = [['all', 'সব'], ['deposit', 'জমা'], ['expense', 'খরচ'], ['settlement', 'Settlement'], ['reversal', 'Reversal']]
const LABEL = { deposit: 'জমা', expense: 'খরচ', settlement: 'Settlement', reversal: 'Reversal' }
export default function LedgerList({ entries, ledger, nameOf, onSelect }) {
  const money = useMoney()
  const [type, setType] = useState('all')
  const [q, setQ] = useState('')
  const [shown, setShown] = useState(25)
  const query = useDebounce(q.trim().toLowerCase(), 250)
  const items = useMemo(() => entries.filter((e) => e.type !== 'revision' && (type === 'all' || e.type === type))
    .filter((e) => !query || [e.description, e.reference, e.id, nameOf(e.paidBy), String(e.amount)].some((v) => String(v || '').toLowerCase().includes(query))), [entries, type, query, nameOf])
  return (
    <div className="space-y-3">
      <Chips options={FILTERS} value={type} onChange={(v) => { setType(v); setShown(25) }} />
      <div className="relative"><Search className="absolute left-3.5 top-3 h-4 w-4 text-gray-400" /><input className="input pl-10" value={q} onChange={(e) => setQ(e.target.value)} placeholder="বিবরণ, সদস্য বা ID দিয়ে খুঁজুন" /></div>
      {items.length === 0 ? <Empty text="কোনো লেনদেন পাওয়া যায়নি।" /> : (
        <div className="card divide-y divide-gray-100 overflow-hidden dark:divide-gray-800">
          {items.slice(0, shown).map((e) => {
            const reversed = ledger.reversed.has(e.id)
            const eff = ledger.effective[e.id] || e
            return (
              <button key={e.id} type="button" onClick={() => onSelect(e)} className={`flex w-full items-center justify-between gap-3 px-3.5 py-3 text-left hover:bg-gray-50 dark:hover:bg-gray-800/40 ${reversed ? 'opacity-50' : ''}`}>
                <div className="min-w-0">
                  <p className={`truncate text-sm font-semibold ${reversed ? 'line-through' : ''}`}>{e.description}</p>
                  <p className="truncate text-[11px] text-gray-500">{LABEL[e.type]} • {nameOf(e.paidBy)} • {fmtDate(e.date)} {ledger.revisionCount[e.id] ? '• সংশোধিত' : ''}</p>
                </div>
                <div className="text-right"><b className={e.type === 'deposit' ? 'text-brand-600' : e.type === 'expense' ? 'text-rose-600' : 'text-sky-600'}>{money(eff.amount)}</b>{reversed && <div><Badge tone="gray">বাতিল</Badge></div>}</div>
              </button>
            )
          })}
        </div>
      )}
      {items.length > shown && <button type="button" className="btn btn-ghost w-full" onClick={() => setShown((s) => s + 25)}>আরও দেখুন ({items.length - shown})</button>}
    </div>
  )
}
