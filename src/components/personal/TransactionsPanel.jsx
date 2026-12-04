import { useMemo, useState } from 'react'
import { Plus, Search } from 'lucide-react'
import TxForm from '../transactions/TxForm'
import TxList from '../transactions/TxList'
import TxDetails from '../transactions/TxDetails'
import { Chips } from '../ui/Form'
import { PeriodFilter } from '../dashboard/DashboardParts'
import { usePersonalActions } from '../../hooks/usePersonalActions'
import { useDebounce } from '../../hooks/useDebounce'
import { useMoney } from '../../hooks/useMoney'
import { activeOnly, filterRange, totalsOf } from '../../utils/finance'
import { periodRange } from '../../utils/dates'

const TYPES = [['all', 'সব'], ['income', 'আয়'], ['expense', 'ব্যয়'], ['trash', 'ট্র্যাশ']]
const SORTS = [['new', 'নতুন আগে'], ['old', 'পুরোনো আগে'], ['high', 'বেশি টাকা'], ['low', 'কম টাকা']]

export default function TransactionsPanel({ uid, profile, tx, cats, budgets }) {
  const money = useMoney()
  const actions = usePersonalActions({ uid, profile, transactions: tx, budgets })
  const [type, setType] = useState('all')
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('')
  const [period, setPeriod] = useState('all')
  const [custom, setCustom] = useState({ from: '', to: '' })
  const [sort, setSort] = useState('new')
  const [form, setForm] = useState(null)
  const [sel, setSel] = useState(null)
  const [edit, setEdit] = useState(null)
  const query = useDebounce(q.trim().toLowerCase(), 250)
  const range = useMemo(() => periodRange(period === 'all' ? 'none' : period, custom), [period, custom])
  const trashCount = useMemo(() => tx.filter((t) => t.status === 'deleted').length, [tx])

  const items = useMemo(() => {
    let list = type === 'trash' ? tx.filter((t) => t.status === 'deleted') : activeOnly(tx).filter((t) => type === 'all' || t.type === type)
    if (cat) list = list.filter((t) => t.category === cat)
    if (period !== 'all') list = filterRange(list, range)
    if (query) list = list.filter((t) => [t.description, t.categoryName, t.reference, t.note, t.source, t.transactionId, String(t.amount)].some((v) => String(v || '').toLowerCase().includes(query)))
    const s = [...list]
    if (sort === 'old') s.sort((a, b) => `${a.date}${a.time || ''}`.localeCompare(`${b.date}${b.time || ''}`))
    else if (sort === 'high') s.sort((a, b) => b.amount - a.amount)
    else if (sort === 'low') s.sort((a, b) => a.amount - b.amount)
    return s
  }, [tx, type, cat, period, range, query, sort])
  const totals = totalsOf(items)
  const allCats = [...cats.expense, ...cats.income]

  return (
    <div className="space-y-3">
      <Chips options={TYPES.map(([k, l]) => [k, k === 'trash' ? `${l} (${trashCount})` : l])} value={type} onChange={setType} />
      <div className="relative"><Search className="absolute left-3.5 top-3 h-4 w-4 text-gray-400" /><input className="input pl-10" value={q} onChange={(e) => setQ(e.target.value)} placeholder="বিবরণ, ক্যাটাগরি, ID বা পরিমাণ দিয়ে খুঁজুন" /></div>
      <div className="grid grid-cols-2 gap-2">
        <select className="input" value={cat} onChange={(e) => setCat(e.target.value)} aria-label="ক্যাটাগরি ফিল্টার"><option value="">সব ক্যাটাগরি</option>{allCats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
        <select className="input" value={sort} onChange={(e) => setSort(e.target.value)} aria-label="সাজান">{SORTS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
      </div>
      <PeriodFilter withAll period={period} custom={custom} onPeriod={setPeriod} onCustom={setCustom} />
      {type !== 'trash' && <p className="text-center text-[11px] text-gray-500">{items.length}টি লেনদেন • আয় {money(totals.income)} • ব্যয় {money(totals.expense)}</p>}
      <TxList key={`${type}${cat}${period}${query}${sort}`} items={items} categories={cats} onSelect={setSel} emptyText={type === 'trash' ? 'ট্র্যাশ খালি।' : 'কোনো লেনদেন পাওয়া যায়নি।'} />
      <div className="no-print fixed right-4 z-30 flex flex-col gap-2 md:bottom-6" style={{ bottom: 'calc(var(--safe-b) + 84px)' }}>
        <button type="button" className="btn btn-danger rounded-full shadow-lg" onClick={() => setForm('expense')}><Plus className="h-4 w-4" />খরচ</button>
        <button type="button" className="btn btn-primary rounded-full shadow-lg" onClick={() => setForm('income')}><Plus className="h-4 w-4" />আয়</button>
      </div>
      {form && <TxForm type={form} categories={cats} onSave={actions.add} onClose={() => setForm(null)} />}
      {sel && !edit && <TxDetails t={sel} onClose={() => setSel(null)} onEdit={() => setEdit(sel)} onTrash={() => actions.trash(sel)} onRestore={() => actions.restore(sel)} />}
      {edit && <TxForm initial={edit} categories={cats} onSave={(p) => actions.edit(edit, p)} onClose={() => { setEdit(null); setSel(null) }} />}
    </div>
  )
}
