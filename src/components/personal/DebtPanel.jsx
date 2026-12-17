import { useMemo, useRef, useState } from 'react'
import { CheckCircle2, Plus } from 'lucide-react'
import Modal from '../ui/Modal'
import { ErrorBox, Field, Segmented } from '../ui/Form'
import SelectWithOther from '../ui/SelectWithOther'
import { Badge, Empty, ErrorState, Skeleton } from '../ui/Feedback'
import { notify } from '../ui/toastApi'
import { api, errMsg } from '../../services/api'
import { invalidate, useQuery } from '../../lib/query'
import { useMoney } from '../../hooks/useMoney'
import { PAYMENT_METHODS } from '../../constants/categories'
import { fmtDate, isValidDateStr, todayStr } from '../../utils/dates'
import { newKey } from '../../utils/format'
import { parseAmount } from '../../utils/validators'

const STATUS = { unpaid: ['red', 'বাকি'], partial: ['amber', 'আংশিক পরিশোধ'], settled: ['green', 'পরিশোধিত'] }
const done = () => invalidate('debt', 'dash')

function DebtForm({ type, initial, onClose }) {
  const key = useRef(newKey('d'))
  const [f, setF] = useState({ type: initial?.type || type, personName: initial?.personName || '', phone: initial?.phone || '', totalAmount: initial?.totalAmount ?? '', issueDate: initial?.issueDate || todayStr(), dueDate: initial?.dueDate || '', note: initial?.note || '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const submit = async (e) => {
    e.preventDefault()
    if (!f.personName.trim()) return setError('ব্যক্তির নাম দিন।')
    const amt = !initial ? parseAmount(f.totalAmount) : { ok: true, value: 0 }
    if (!initial && !amt.ok) return setError('সঠিক টাকার পরিমাণ দিন (০-এর বেশি)।')
    if (!initial && !isValidDateStr(f.issueDate)) return setError('সঠিক লেনদেনের তারিখ দিন।')
    setBusy(true); setError('')
    try {
      if (initial) await api.patch(`/debts/${initial._id}`, { personName: f.personName.trim(), phone: f.phone, dueDate: f.dueDate, note: f.note })
      else await api.post('/debts', { clientId: key.current, type: f.type, personName: f.personName.trim(), phone: f.phone, totalAmount: amt.value, issueDate: f.issueDate, dueDate: f.dueDate, note: f.note })
      done(); notify.success('সংরক্ষিত হয়েছে'); onClose()
    } catch (err) { if (err.code === 'DUPLICATE') { done(); onClose(); return } setError(errMsg(err)); setBusy(false) }
  }
  return (
    <Modal title={initial ? 'ধার/দেনা সম্পাদনা' : 'নতুন ধার / দেনা'} onClose={busy ? undefined : onClose}>
      <form onSubmit={submit} noValidate>
        {!initial && <Segmented className="mb-3" value={f.type} onChange={(t) => setF({ ...f, type: t })} options={[['receivable', 'আমি টাকা পাবো'], ['payable', 'আমাকে দিতে হবে', 'danger']]} />}
        <ErrorBox>{error}</ErrorBox>
        <Field label="ব্যক্তির নাম *"><input className="input" value={f.personName} onChange={set('personName')} /></Field>
        <Field label="ফোন (ঐচ্ছিক)"><input className="input" inputMode="tel" value={f.phone} onChange={set('phone')} /></Field>
        <Field label="টাকার পরিমাণ *" hint={initial ? 'মূল পরিমাণ পরিবর্তনযোগ্য নয়' : ''}><input className="input" inputMode="decimal" value={f.totalAmount} onChange={set('totalAmount')} disabled={!!initial} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="লেনদেনের তারিখ"><input type="date" className="input" value={f.issueDate} onChange={set('issueDate')} disabled={!!initial} /></Field>
          <Field label="পরিশোধের তারিখ"><input type="date" className="input" value={f.dueDate} onChange={set('dueDate')} /></Field>
        </div>
        <Field label="নোট"><input className="input" value={f.note} onChange={set('note')} /></Field>
        <button type="submit" disabled={busy} className="btn btn-primary w-full">{busy ? 'সংরক্ষণ হচ্ছে…' : 'সংরক্ষণ করুন'}</button>
      </form>
    </Modal>
  )
}

function DebtDetails({ debt, onClose, onEdit }) {
  const money = useMoney()
  const key = useRef(newKey('p'))
  const pays = useQuery(['debt', 'pay', debt._id], () => api.get(`/debts/${debt._id}/payments`))
  const [f, setF] = useState({ amount: '', date: todayStr(), method: 'Cash', note: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const pay = async (e) => {
    e.preventDefault()
    const amt = parseAmount(f.amount)
    if (!amt.ok) return setError('সঠিক টাকার পরিমাণ দিন (০-এর বেশি)।')
    if (amt.value > debt.remaining) return setError('বাকি টাকার চেয়ে বেশি পরিশোধ করা যাবে না।')
    if (!isValidDateStr(f.date)) return setError('সঠিক তারিখ দিন।')
    setBusy(true); setError('')
    try { await api.post(`/debts/${debt._id}/payments`, { clientId: key.current, amount: amt.value, date: f.date, method: f.method, note: f.note }); key.current = newKey('p'); done(); invalidate('debt'); notify.success('পরিশোধ যোগ হয়েছে'); setF({ ...f, amount: '', note: '' }) } catch (err) { setError(errMsg(err)) } finally { setBusy(false) }
  }
  return (
    <Modal title={`${debt.personName} - হিসাব`} onClose={busy ? undefined : onClose}>
      <div className="mb-3 grid grid-cols-3 gap-2 rounded-xl bg-gray-50 p-3 text-center text-xs dark:bg-gray-800">
        <div><p className="text-gray-500">মোট</p><p className="font-bold">{money(debt.totalAmount)}</p></div>
        <div><p className="text-gray-500">পরিশোধিত</p><p className="font-bold text-brand-600">{money(debt.paid)}</p></div>
        <div><p className="text-gray-500">বাকি</p><p className="font-bold text-rose-600">{money(Math.max(0, debt.remaining))}</p></div>
      </div>
      {debt.note && <p className="mb-2 text-xs text-gray-500">নোট: {debt.note}</p>}
      {debt.remaining > 0 && (
        <form onSubmit={pay} className="mb-3 space-y-2" noValidate>
          <ErrorBox>{error}</ErrorBox>
          <div className="grid grid-cols-2 gap-2">
            <input className="input" inputMode="decimal" placeholder="আংশিক/পূর্ণ পরিশোধ" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} />
            <input type="date" className="input" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} />
            <SelectWithOther section="payment" fieldKey="payment_method" options={PAYMENT_METHODS.map((m) => ({ value: m, label: m }))} value={f.method} onChange={(v, l) => setF({ ...f, method: l || v })} title="পেমেন্ট মাধ্যম" />
            <input className="input" placeholder="নোট" value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} />
          </div>
          <button type="submit" disabled={busy} className="btn btn-primary w-full">{busy ? 'যোগ হচ্ছে…' : 'পরিশোধ যোগ করুন'}</button>
        </form>
      )}
      <p className="mb-1 text-xs font-bold text-gray-500">পরিশোধের ইতিহাস</p>
      {pays.loading ? <Skeleton rows={1} h="h-10" /> : (pays.data?.items || []).length === 0 ? <p className="text-xs text-gray-400">এখনো কোনো পরিশোধ নেই।</p> : pays.data.items.map((p) => (
        <div key={p._id} className="mb-1.5 flex justify-between rounded-lg bg-gray-50 p-2.5 text-xs dark:bg-gray-800/60"><span>{fmtDate(p.date)} • {p.method}{p.note ? ` • ${p.note}` : ''}</span><b className="text-brand-600">{money(p.amount)}</b></div>
      ))}
      <button type="button" className="btn btn-ghost mt-3 w-full" onClick={onEdit}>তথ্য সম্পাদনা</button>
    </Modal>
  )
}

export default function DebtPanel({ autoAdd }) {
  const money = useMoney()
  const q = useQuery(['debt', 'list'], () => api.get('/debts'))
  const [tab, setTab] = useState('receivable')
  const [form, setForm] = useState(!!autoAdd)
  const [sel, setSel] = useState(null)
  const [edit, setEdit] = useState(null)
  const list = useMemo(() => (q.data?.items || []).filter((d) => d.type === tab), [q.data, tab])
  const live = sel ? (q.data?.items || []).find((d) => d._id === sel) : null
  if (q.error && !q.data) return <ErrorState error={q.error} onRetry={q.refetch} />
  if (q.loading) return <Skeleton rows={3} />
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <Segmented className="flex-1" value={tab} onChange={setTab} options={[['receivable', `আমি পাবো (${money(q.data?.totals.receivable || 0)})`], ['payable', `দিতে হবে (${money(q.data?.totals.payable || 0)})`, 'danger']]} />
        <button type="button" className="btn btn-primary" onClick={() => setForm(true)} aria-label="যুক্ত করুন"><Plus className="h-4 w-4" /></button>
      </div>
      {list.length === 0 ? <Empty text="কোনো ধার-দেনার হিসাব নেই।" /> : list.map((d) => {
        const [tone, label] = STATUS[d.status] || ['gray', d.status || 'অজানা']
        const overdue = d.remaining > 0 && d.dueDate && d.dueDate < todayStr()
        return (
          <button key={d._id} type="button" onClick={() => setSel(d._id)} className="card flex w-full items-center justify-between p-4 text-start">
            <div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><p className="truncate text-sm font-bold">{d.personName}</p><Badge tone={tone}>{d.status === 'settled' && <CheckCircle2 className="me-0.5 inline h-3 w-3" />}{label}</Badge>{overdue && <Badge tone="red">মেয়াদোত্তীর্ণ</Badge>}</div>
              <p className="text-[11px] text-gray-500">{fmtDate(d.issueDate)} • মোট {money(d.totalAmount)}{d.dueDate ? ` • শেষ ${fmtDate(d.dueDate)}` : ''}</p></div>
            <div className="text-end"><p className="text-[11px] text-gray-400">বাকি</p><p className={`text-sm font-bold ${tab === 'receivable' ? 'text-brand-600' : 'text-rose-600'}`}>{money(Math.max(0, d.remaining))}</p></div>
          </button>
        )
      })}
      {form && <DebtForm type={tab} onClose={() => setForm(false)} />}
      {live && !edit && <DebtDetails debt={live} onClose={() => setSel(null)} onEdit={() => setEdit(live)} />}
      {edit && <DebtForm type={edit.type} initial={edit} onClose={() => setEdit(null)} />}
    </div>
  )
}
