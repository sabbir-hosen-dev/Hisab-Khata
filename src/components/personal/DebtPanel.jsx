import { useMemo, useState } from 'react'
import { CheckCircle2, Plus } from 'lucide-react'
import Modal from '../ui/Modal'
import { ErrorBox, Field, Segmented } from '../ui/Form'
import { Badge, Empty } from '../ui/Feedback'
import { useToast } from '../ui/Toast'
import { useMoney } from '../../hooks/useMoney'
import { addDebtPayment, createDebt, updateDebt } from '../../services/transactions/debtService'
import { errMsg } from '../../services/firebase/guard'
import { PAYMENT_METHODS } from '../../constants/categories'
import { fmtDate, todayStr } from '../../utils/dates'
import { check, debtSchema } from '../../utils/validators'

const STATUS = { unpaid: ['red', 'বাকি'], partial: ['amber', 'আংশিক পরিশোধ'], settled: ['green', 'পরিশোধিত'] }

function DebtForm({ uid, type, initial, onClose }) {
  const toast = useToast()
  const [f, setF] = useState({ type: initial?.type || type, personName: initial?.personName || '', phone: initial?.phone || '', totalAmount: initial?.totalAmount ?? '', issueDate: initial?.issueDate || todayStr(), dueDate: initial?.dueDate || '', note: initial?.note || '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const submit = async (e) => {
    e.preventDefault()
    const v = check(debtSchema, f)
    if (!v.ok) return setError(v.error)
    setError(''); setBusy(true)
    try { if (initial) await updateDebt(initial.id, f); else await createDebt(uid, { ...f, totalAmount: v.data.totalAmount }); toast.success('সংরক্ষিত হয়েছে'); onClose() } catch (err) { setError(errMsg(err)) } finally { setBusy(false) }
  }
  return (
    <Modal title={initial ? 'ধার/দেনা সম্পাদনা' : 'নতুন ধার / দেনা'} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        {!initial && <Segmented className="mb-3" value={f.type} onChange={(t) => setF({ ...f, type: t })} options={[['receivable', 'আমি টাকা পাবো'], ['payable', 'আমাকে দিতে হবে', 'danger']]} />}
        <ErrorBox>{error}</ErrorBox>
        <Field label="ব্যক্তির নাম *"><input className="input" value={f.personName} onChange={set('personName')} /></Field>
        <Field label="ফোন (ঐচ্ছিক)"><input className="input" inputMode="tel" value={f.phone} onChange={set('phone')} /></Field>
        <Field label="টাকার পরিমাণ *" hint={initial ? 'মূল পরিমাণ পরিবর্তনযোগ্য নয়' : ''}><input className="input" inputMode="decimal" value={f.totalAmount} onChange={set('totalAmount')} disabled={!!initial} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="লেনদেনের তারিখ"><input type="date" className="input" value={f.issueDate} onChange={set('issueDate')} disabled={!!initial} /></Field>
          <Field label="পরিশোধের সম্ভাব্য তারিখ"><input type="date" className="input" value={f.dueDate} onChange={set('dueDate')} /></Field>
        </div>
        <Field label="নোট"><input className="input" value={f.note} onChange={set('note')} /></Field>
        <button type="submit" disabled={busy} className="btn btn-primary w-full">{busy ? 'সংরক্ষণ হচ্ছে…' : 'সংরক্ষণ করুন'}</button>
      </form>
    </Modal>
  )
}

function DebtDetails({ uid, debt, payments, onClose, onEdit }) {
  const money = useMoney()
  const toast = useToast()
  const [f, setF] = useState({ amount: '', date: todayStr(), method: 'Cash', note: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const history = payments.filter((p) => p.debtId === debt.id)
  const pay = async (e) => {
    e.preventDefault()
    setError(''); setBusy(true)
    try { await addDebtPayment(uid, debt, f); toast.success('পরিশোধ যোগ হয়েছে'); setF({ ...f, amount: '', note: '' }) } catch (err) { setError(errMsg(err)) } finally { setBusy(false) }
  }
  return (
    <Modal title={`${debt.personName} - হিসাব`} onClose={onClose}>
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
            <select className="input" value={f.method} onChange={(e) => setF({ ...f, method: e.target.value })}>{PAYMENT_METHODS.map((m) => <option key={m}>{m}</option>)}</select>
            <input className="input" placeholder="নোট" value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} />
          </div>
          <button type="submit" disabled={busy} className="btn btn-primary w-full">{busy ? 'যোগ হচ্ছে…' : 'পরিশোধ যোগ করুন'}</button>
        </form>
      )}
      <p className="mb-1 text-xs font-bold text-gray-500">পরিশোধের ইতিহাস</p>
      {history.length === 0 ? <p className="text-xs text-gray-400">এখনো কোনো পরিশোধ নেই।</p> : history.map((p) => (
        <div key={p.id} className="mb-1.5 flex justify-between rounded-lg bg-gray-50 p-2.5 text-xs dark:bg-gray-800/60"><span>{fmtDate(p.date)} • {p.method}{p.note ? ` • ${p.note}` : ''}</span><b className="text-brand-600">{money(p.amount)}</b></div>
      ))}
      <button type="button" className="btn btn-ghost mt-3 w-full" onClick={onEdit}>তথ্য সম্পাদনা</button>
    </Modal>
  )
}

export default function DebtPanel({ uid, debts, autoAdd }) {
  const money = useMoney()
  const [tab, setTab] = useState('receivable')
  const [form, setForm] = useState(!!autoAdd)
  const [sel, setSel] = useState(null)
  const [edit, setEdit] = useState(null)
  const list = useMemo(() => (debts.data || []).filter((d) => d.type === tab), [debts.data, tab])
  const live = sel ? (debts.data || []).find((d) => d.id === sel) : null
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <Segmented className="flex-1" value={tab} onChange={setTab} options={[['receivable', 'আমি পাবো'], ['payable', 'আমাকে দিতে হবে', 'danger']]} />
        <button type="button" className="btn btn-primary" onClick={() => setForm(true)}><Plus className="h-4 w-4" />যুক্ত করুন</button>
      </div>
      {list.length === 0 ? <Empty text="কোনো ধার-দেনার হিসাব নেই।" /> : list.map((d) => {
        const [tone, label] = STATUS[d.status]
        const overdue = d.remaining > 0 && d.dueDate && d.dueDate < todayStr()
        return (
          <button key={d.id} type="button" onClick={() => setSel(d.id)} className="card flex w-full items-center justify-between p-4 text-left">
            <div className="min-w-0"><div className="flex items-center gap-2"><p className="truncate text-sm font-bold">{d.personName}</p><Badge tone={tone}>{d.status === 'settled' && <CheckCircle2 className="mr-0.5 inline h-3 w-3" />}{label}</Badge>{overdue && <Badge tone="red">মেয়াদোত্তীর্ণ</Badge>}</div>
              <p className="text-[11px] text-gray-500">{fmtDate(d.issueDate)} • মোট {money(d.totalAmount)}{d.dueDate ? ` • শেষ ${fmtDate(d.dueDate)}` : ''}</p></div>
            <div className="text-right"><p className="text-[11px] text-gray-400">বাকি</p><p className={`text-sm font-bold ${tab === 'receivable' ? 'text-brand-600' : 'text-rose-600'}`}>{money(Math.max(0, d.remaining))}</p></div>
          </button>
        )
      })}
      {form && <DebtForm uid={uid} type={tab} onClose={() => setForm(false)} />}
      {live && !edit && <DebtDetails uid={uid} debt={live} payments={debts.payments} onClose={() => setSel(null)} onEdit={() => setEdit(live)} />}
      {edit && <DebtForm uid={uid} type={edit.type} initial={edit} onClose={() => setEdit(null)} />}
    </div>
  )
}
