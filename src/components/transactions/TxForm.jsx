import { useRef, useState } from 'react'
import Modal from '../ui/Modal'
import { ErrorBox, Field, Segmented } from '../ui/Form'
import ImagePicker from '../ui/ImagePicker'
import { useToast } from '../ui/Toast'
import { errMsg } from '../../services/firebase/guard'
import { PAYMENT_METHODS } from '../../constants/categories'
import { nowTimeStr, todayStr } from '../../utils/dates'
import { check, personalTxSchema } from '../../utils/validators'
import { newId } from '../../utils/id'

// Add or edit an income/expense. `onSave(payload, idempotencyKey)` must throw on failure.
export default function TxForm({ type: initialType = 'expense', initial, categories, onSave, onClose }) {
  const editing = !!initial
  const toast = useToast()
  const key = useRef(newId('TXN'))
  const [type, setType] = useState(initial?.type || initialType)
  const list = type === 'income' ? categories.income : categories.expense
  const [f, setF] = useState(() => ({
    amount: initial?.amount ?? '', category: initial?.category || list[0]?.id || '', description: initial?.description || '', source: initial?.source || '',
    date: initial?.date || todayStr(), time: initial?.time || nowTimeStr(), paymentMethod: initial?.paymentMethod || 'Cash',
    reference: initial?.reference || '', note: initial?.note || '', receiptUrl: initial?.receiptUrl || '',
  }))
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const switchType = (t) => { setType(t); setF((p) => ({ ...p, category: (t === 'income' ? categories.income : categories.expense)[0]?.id || '' })) }
  const submit = async (e) => {
    e.preventDefault()
    const v = check(personalTxSchema, f)
    if (!v.ok) return setError(v.error)
    const cat = list.find((c) => c.id === f.category)
    setError(''); setBusy(true)
    try {
      await onSave({ ...f, amount: v.data.amount, type, categoryName: cat?.name || 'অন্যান্য', description: f.description.trim() || cat?.name || '' }, key.current)
      toast.success(editing ? 'লেনদেন আপডেট হয়েছে' : type === 'income' ? 'আয় যোগ হয়েছে' : 'খরচ সংরক্ষিত হয়েছে')
      onClose()
    } catch (err) { setError(errMsg(err)) } finally { setBusy(false) }
  }
  return (
    <Modal title={editing ? 'লেনদেন সম্পাদনা' : type === 'income' ? 'নতুন আয় যোগ করুন' : 'নতুন খরচ যোগ করুন'} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        {!editing && <Segmented className="mb-3" value={type} onChange={switchType} options={[['expense', 'ব্যয় / খরচ (-)', 'danger'], ['income', 'আয় (+)']]} />}
        <ErrorBox>{error}</ErrorBox>
        <Field label="টাকার পরিমাণ *"><input className="input text-lg font-bold" inputMode="decimal" autoFocus value={f.amount} onChange={set('amount')} placeholder="0.00" /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="ক্যাটাগরি *"><select className="input" value={f.category} onChange={set('category')}>{list.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
          <Field label="পেমেন্ট মাধ্যম"><select className="input" value={f.paymentMethod} onChange={set('paymentMethod')}>{PAYMENT_METHODS.map((m) => <option key={m}>{m}</option>)}</select></Field>
        </div>
        <Field label="বিবরণ"><input className="input" value={f.description} onChange={set('description')} placeholder={type === 'income' ? 'যেমন: অক্টোবরের বেতন' : 'যেমন: দুপুরের খাবার'} /></Field>
        {type === 'income' && <Field label="আয়ের উৎস"><input className="input" value={f.source} onChange={set('source')} placeholder="কোম্পানি / ব্যক্তির নাম" /></Field>}
        <div className="grid grid-cols-2 gap-3">
          <Field label="তারিখ *"><input type="date" className="input" value={f.date} onChange={set('date')} /></Field>
          <Field label="সময়"><input type="time" className="input" value={f.time} onChange={set('time')} /></Field>
        </div>
        <Field label="পেমেন্ট Transaction ID (ঐচ্ছিক)"><input className="input" value={f.reference} onChange={set('reference')} placeholder="bKash/Bank রেফারেন্স" /></Field>
        <Field label="নোট"><input className="input" value={f.note} onChange={set('note')} /></Field>
        <ImagePicker value={f.receiptUrl} onChange={(u) => setF({ ...f, receiptUrl: u })} label="রসিদ / ছবি (ঐচ্ছিক)" />
        <button type="submit" disabled={busy} className={`btn w-full ${type === 'income' ? 'btn-primary' : 'btn-danger'}`}>{busy ? 'সংরক্ষণ হচ্ছে…' : editing ? 'আপডেট করুন' : type === 'income' ? 'আয় সংরক্ষণ করুন' : 'খরচ সংরক্ষণ করুন'}</button>
      </form>
    </Modal>
  )
}
