import { useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Archive, Plus, Search } from 'lucide-react'
import Modal from '../../components/ui/Modal'
import { ErrorBox, Field, Chips } from '../../components/ui/Form'
import CustomSelect from '../../components/ui/CustomSelect'
import SelectWithOther from '../../components/ui/SelectWithOther'
import { Badge, Empty, ErrorState, PageHeader, Skeleton } from '../../components/ui/Feedback'
import { notify } from '../../components/ui/toastApi'
import { api, errMsg } from '../../services/api'
import { invalidate, useQuery } from '../../lib/query'
import { useApp } from '../../contexts/AppContext'
import { useT } from '../../hooks/useT'
import { useMoney } from '../../hooks/useMoney'
import { useDebounce } from '../../hooks/useDebounce'
import { fmtDate } from '../../utils/dates'
import { newKey } from '../../utils/format'

export const LEDGER_CATEGORIES = [['person', 'ব্যক্তি'], ['shop', 'দোকান'], ['family', 'পরিবার'], ['friend', 'বন্ধু'], ['provider', 'সেবা প্রদানকারী']].map(([value, label]) => ({ value, label }))
const SORTS = [['newest', 'সাম্প্রতিক আগে'], ['oldest', 'পুরোনো আগে'], ['highest', 'বেশি টাকার লেনদেন']]

export function LedgerForm({ initial, onClose, onSaved }) {
  const key = useRef(newKey('k'))
  const [f, setF] = useState({ name: initial?.name || '', category: initial?.category || '', categoryId: initial?.categoryId || '', phone: initial?.phone || '', address: initial?.address || '', notes: initial?.notes || '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (e) => {
    e.preventDefault()
    if (!f.name.trim()) return setError('হিসাবের নাম দিন।')
    if (!f.category) return setError('ক্যাটাগরি নির্বাচন করুন।')
    setBusy(true); setError('')
    const body = { name: f.name.trim(), category: f.category, categoryId: f.categoryId, phone: f.phone, address: f.address, notes: f.notes }
    try {
      const r = initial ? await api.patch(`/kitab/ledgers/${initial._id}`, body) : await api.post('/kitab/ledgers', { ...body, clientId: key.current })
      invalidate('kitab', 'cv'); notify.success('হিসাব সংরক্ষিত হয়েছে'); onSaved?.(r.item); onClose()
    } catch (err) { if (err.code === 'DUPLICATE') { invalidate('kitab'); onClose(); return } setError(errMsg(err)); setBusy(false) }
  }
  return (
    <Modal title={initial ? 'হিসাব সম্পাদনা' : 'নতুন হিসাব তৈরি করুন'} onClose={busy ? undefined : onClose}>
      <form onSubmit={submit} noValidate><ErrorBox>{error}</ErrorBox>
        <Field label="নাম *"><input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="যেমন: করিম সাহেব / মুদি দোকান" /></Field>
        <Field label="ক্যাটাগরি *"><SelectWithOther section="kitab" fieldKey="ledger_category" options={LEDGER_CATEGORIES} value={f.categoryId || LEDGER_CATEGORIES.find((c) => c.label === f.category)?.value || ''} title="হিসাবের ক্যাটাগরি" placeholder="ক্যাটাগরি নির্বাচন করুন" onChange={(v, label) => setF({ ...f, category: label, categoryId: LEDGER_CATEGORIES.some((c) => c.value === v) ? '' : v })} /></Field>
        <Field label="ফোন (ঐচ্ছিক)"><input className="input" inputMode="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field>
        <Field label="ঠিকানা (ঐচ্ছিক)"><input className="input" value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} /></Field>
        <Field label="নোট (ঐচ্ছিক)"><input className="input" value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} /></Field>
        <button type="submit" disabled={busy} className="btn btn-primary w-full">{busy ? 'সংরক্ষণ হচ্ছে…' : 'সংরক্ষণ করুন'}</button>
      </form>
    </Modal>
  )
}

export default function KitabPage() {
  const t = useT()
  const money = useMoney()
  const { settings } = useApp()
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('')
  const [sort, setSort] = useState(settings.kitab.sort)
  const [archived, setArchived] = useState('false')
  const [form, setForm] = useState(false)
  const search = useDebounce(q.trim(), 300)
  const params = { q: search || undefined, category: cat || undefined, sort, archived }
  const res = useQuery(['kitab', 'ledgers', params], () => api.get('/kitab/ledgers', params))
  const all = useQuery(['kitab', 'ledgers', 'cats'], () => api.get('/kitab/ledgers'))
  const cats = useMemo(() => [...new Set((all.data?.items || []).map((l) => l.category))].map((c) => ({ value: c, label: c })), [all.data])
  const items = res.data?.items || []
  const grouped = useMemo(() => (settings.kitab.groupByCategory ? Object.entries(items.reduce((m, l) => { (m[l.category] ||= []).push(l); return m }, {})) : [['', items]]), [items, settings.kitab.groupByCategory])
  return (
    <div className="space-y-4">
      <PageHeader title={t('kitab')} desc="প্রতিটি মানুষ বা দোকানের আলাদা লেনদেনের খাতা" action={<button type="button" className="btn btn-primary" onClick={() => setForm(true)}><Plus className="h-4 w-4" />নতুন হিসাব</button>} />
      <Chips options={[['false', 'সক্রিয়'], ['true', 'আর্কাইভ']]} value={archived} onChange={setArchived} />
      <div className="relative"><Search className="absolute start-3.5 top-3 h-4 w-4 text-gray-400" /><input className="input ps-10" value={q} onChange={(e) => setQ(e.target.value)} placeholder="নাম দিয়ে খুঁজুন" /></div>
      <div className="grid grid-cols-2 gap-2">
        <CustomSelect value={cat} clearable allLabel="সব ক্যাটাগরি" placeholder="সব ক্যাটাগরি" options={cats} onChange={setCat} title="ক্যাটাগরি" />
        <CustomSelect value={sort} options={SORTS.map(([v, l]) => ({ value: v, label: l }))} onChange={setSort} title="সাজান" />
      </div>
      {res.error && !res.data ? <ErrorState error={res.error} onRetry={res.refetch} /> : res.loading ? <Skeleton rows={3} h="h-24" /> : items.length === 0 ? <Empty icon={Archive} text={archived === 'true' ? 'কোনো আর্কাইভ করা হিসাব নেই।' : 'এখনো কোনো হিসাব তৈরি করা হয়নি।'} action={archived === 'false' && <button type="button" className="btn btn-primary" onClick={() => setForm(true)}>প্রথম হিসাব তৈরি করুন</button>} /> : grouped.map(([g, list]) => (
        <div key={g || 'all'} className="space-y-2.5">
          {g && <p className="text-xs font-bold text-gray-500">{g}</p>}
          {list.map((l) => (
            <Link key={l._id} to={`/kitab/${l._id}`} className="card block p-4 transition hover:shadow-md">
              <div className="flex items-center justify-between gap-2"><p className="truncate text-sm font-bold">{l.name}</p><Badge tone="blue">{l.category}</Badge></div>
              <div className="mt-2 grid grid-cols-3 gap-2 text-center text-[11px]">
                <div><p className="text-gray-500">দিয়েছি</p><p className="font-bold">{money(l.given)}</p></div>
                <div><p className="text-gray-500">ফেরত/পেয়েছি</p><p className="font-bold">{money(l.received)}</p></div>
                <div><p className="text-gray-500">{l.net > 0 ? 'আমি পাবো' : l.net < 0 ? 'আমি দেবো' : 'বাকি'}</p><p className={`font-bold ${l.net > 0 ? 'text-brand-600' : l.net < 0 ? 'text-rose-600' : ''}`}>{money(Math.abs(l.net))}</p></div>
              </div>
              <p className="mt-2 text-[10px] text-gray-400">{l.count}টি লেনদেন{l.lastDate ? ` • সর্বশেষ ${fmtDate(l.lastDate)}` : ''}</p>
            </Link>
          ))}
        </div>
      ))}
      {form && <LedgerForm onClose={() => setForm(false)} />}
    </div>
  )
}
