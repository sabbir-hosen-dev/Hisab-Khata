import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Filter, Plus, Search } from 'lucide-react'
import TxList from './TxList'
import TxDetails from './TxDetails'
import TxForm from './TxForm'
import FilterSheet, { EMPTY_FILTERS, countActive, filtersToQuery } from './FilterSheet'
import { Chips } from '../ui/Form'
import CustomSelect from '../ui/CustomSelect'
import { Empty, ErrorState, Skeleton } from '../ui/Feedback'
import { useQuery } from '../../lib/query'
import { api } from '../../services/api'
import { useApp } from '../../contexts/AppContext'
import { useDebounce } from '../../hooks/useDebounce'
import { useMoney } from '../../hooks/useMoney'
import { useAccounts } from '../../hooks/useData'

const TYPES = [['all', 'সব'], ['income', 'আয়'], ['expense', 'ব্যয়'], ['transfer', 'ট্রান্সফার'], ['trash', 'ট্র্যাশ']]
const SORTS = [['new', 'নতুন আগে'], ['old', 'পুরোনো আগে'], ['high', 'বেশি টাকা'], ['low', 'কম টাকা']]
const PAGE = 25

export default function TxExplorer() {
  const { settings } = useApp()
  const money = useMoney()
  const [params] = useSearchParams()
  const defaults = useMemo(() => ({ ...EMPTY_FILTERS, period: settings.financial.defaultRange || 'month' }), [settings.financial.defaultRange])
  const [filters, setFilters] = useState(() => ({ ...defaults, period: params.get('from') ? 'custom' : defaults.period, from: params.get('from') || '', to: params.get('to') || '', category: params.get('category') || '', accountId: params.get('account') || '' }))
  const [tab, setTab] = useState('all')
  const [q, setQ] = useState('')
  const [sort, setSort] = useState('new')
  const [limit, setLimit] = useState(PAGE)
  const [sheet, setSheet] = useState(false)
  const [sel, setSel] = useState(null)
  const [form, setForm] = useState(null)
  const search = useDebounce(q.trim(), 300)
  const accounts = useAccounts()
  const accMap = useMemo(() => Object.fromEntries((accounts.data?.items || []).map((a) => [a._id, a.name])), [accounts.data])
  const query = useMemo(() => ({ ...filtersToQuery(filters), type: ['income', 'expense', 'transfer'].includes(tab) ? tab : filters.type || undefined, status: tab === 'trash' ? 'deleted' : 'active', q: search || undefined, sort, limit, page: 1 }), [filters, tab, search, sort, limit])
  const res = useQuery(['tx', 'list', query], () => api.get('/transactions', query))
  const reset = (fn) => (v) => { setLimit(PAGE); fn(v) }
  const items = res.data?.items || []
  const active = countActive(filters, defaults)
  return (
    <div className="space-y-3">
      <Chips options={TYPES} value={tab} onChange={reset(setTab)} />
      <div className="flex gap-2">
        <div className="relative flex-1"><Search className="absolute start-3.5 top-3 h-4 w-4 text-gray-400" /><input className="input ps-10" value={q} onChange={(e) => { setQ(e.target.value); setLimit(PAGE) }} placeholder="বিবরণ, ক্যাটাগরি, ID বা পরিমাণ" /></div>
        <button type="button" className="btn btn-ghost relative !px-3.5" onClick={() => setSheet(true)} aria-label="ফিল্টার"><Filter className="h-4 w-4" />{active > 0 && <span className="absolute -end-1 -top-1 rounded-full bg-brand-600 px-1.5 text-[10px] text-white">{active}</span>}</button>
      </div>
      <CustomSelect value={sort} options={SORTS.map(([v, l]) => ({ value: v, label: l }))} onChange={reset(setSort)} title="সাজান" />
      {res.data && tab !== 'trash' && <p className="text-center text-[11px] text-gray-500">{res.data.total}টি লেনদেন • আয় {money(res.data.totals.income)} • ব্যয় {money(res.data.totals.expense)}</p>}
      {res.error && !res.data ? <ErrorState error={res.error} onRetry={res.refetch} /> : res.loading ? <Skeleton rows={5} /> : items.length === 0 ? <Empty text={tab === 'trash' ? 'ট্র্যাশ খালি।' : 'কোনো লেনদেন পাওয়া যায়নি।'} /> : <TxList items={items} accounts={accMap} onSelect={setSel} />}
      {res.data && res.data.total > items.length && <button type="button" className="btn btn-ghost w-full" disabled={res.fetching} onClick={() => setLimit((l) => l + PAGE)}>{res.fetching ? 'লোড হচ্ছে…' : `আরও দেখুন (${res.data.total - items.length})`}</button>}
      <div className="no-print fixed end-4 z-30 flex flex-col gap-2 md:bottom-6" style={{ bottom: 'calc(var(--safe-b) + 84px)' }}>
        <button type="button" className="btn btn-danger rounded-full shadow-lg" onClick={() => setForm('expense')}><Plus className="h-4 w-4" />খরচ</button>
        <button type="button" className="btn btn-primary rounded-full shadow-lg" onClick={() => setForm('income')}><Plus className="h-4 w-4" />আয়</button>
      </div>
      {sheet && <FilterSheet initial={filters} defaults={defaults} fields={['period', 'account', 'category', 'payment', 'amount']} onApply={(f) => { setLimit(PAGE); setFilters(f) }} onClose={() => setSheet(false)} />}
      {form && <TxForm type={form} onClose={() => setForm(null)} />}
      {sel && <TxDetails t={sel} accounts={accMap} onClose={() => setSel(null)} />}
    </div>
  )
}
