import { useMemo, useRef, useState } from 'react'
import Modal, { ConfirmModal } from '../ui/Modal'
import { ErrorBox, Field } from '../ui/Form'
import CustomSelect from '../ui/CustomSelect'
import SelectWithOther from '../ui/SelectWithOther'
import ImagePicker from '../ui/ImagePicker'
import { notify } from '../ui/toastApi'
import { api, errMsg } from '../../services/api'
import { invalidate } from '../../lib/query'
import { useApp } from '../../contexts/AppContext'
import { useAccountOptions, categoryOptions } from '../../hooks/useData'
import { PAYMENT_METHODS } from '../../constants/categories'
import { isValidDateStr, nowTimeStr, todayStr } from '../../utils/dates'
import { newKey, toNum } from '../../utils/format'
import { parseAmount } from '../../utils/validators'
import { useMoney } from '../../hooks/useMoney'

// Income and expense have separate forms (type is fixed by the caller). Works for add and edit.
export default function TxForm({ type, initial, onClose, onSaved }) {
  const { settings } = useApp()
  const fin = settings.financial
  const money = useMoney()
  const acc = useAccountOptions()
  const editing = !!initial
  const key = useRef(newKey('t'))
  const base = useMemo(() => categoryOptions(type), [type])
  const defCat = type === 'income' ? fin.defaultCategoryIncome : fin.defaultCategoryExpense
  const defOpt = base.find((o) => o.value === defCat)
  const [f, setF] = useState(() => ({
    amount: initial?.amount ?? '', accountId: initial?.accountId || fin.defaultAccountId || '', categoryId: initial?.categoryId || defOpt?.value || '', categoryName: initial?.categoryName || defOpt?.label || '',
    description: initial?.description || '', date: initial?.date || todayStr(), time: initial?.time || nowTimeStr(), paymentMethod: initial?.paymentMethod || fin.defaultPaymentMethod || 'Cash',
    reference: initial?.reference || '', note: initial?.note || '', receiptUrl: initial?.receiptUrl || '',
  }))
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const accountId = f.accountId || acc.items.find((a) => a.isDefault)?._id || acc.items[0]?._id || ''
  const isIncome = type === 'income'

  const validate = () => {
    const amt = parseAmount(f.amount)
    if (!amt.ok) return 'সঠিক টাকার পরিমাণ দিন (০-এর বেশি)।'
    if (!accountId) return 'অ্যাকাউন্ট নির্বাচন করুন।'
    if (!f.categoryId) return 'ক্যাটাগরি নির্বাচন করুন।'
    if (!isValidDateStr(f.date)) return 'সঠিক তারিখ দিন।'
    return ''
  }
  const save = async () => {
    setBusy(true); setError('')
    const amt = parseAmount(f.amount)
    const body = { amount: amt.ok ? amt.value : toNum(f.amount), accountId, categoryId: f.categoryId, categoryName: f.categoryName, description: f.description.trim() || f.categoryName, note: f.note, date: f.date, time: f.time, paymentMethod: f.paymentMethod, reference: f.reference, receiptUrl: f.receiptUrl }
    try {
      const r = editing ? await api.patch(`/transactions/${initial._id}`, body) : await api.post('/transactions', { ...body, type, clientId: key.current })
      invalidate('tx', 'acc', 'dash', 'plan', 'notif')
      notify.success(editing ? 'লেনদেন আপডেট হয়েছে' : isIncome ? 'আয় যোগ হয়েছে' : 'খরচ সংরক্ষিত হয়েছে')
      onSaved?.(r.item)
      onClose()
    } catch (e) {
      if (e.code === 'DUPLICATE') { notify.info('এই লেনদেন আগেই সংরক্ষিত হয়েছে'); invalidate('tx', 'acc', 'dash'); onClose(); return }
      setError(errMsg(e)); setBusy(false); setConfirm(false)
    }
  }
  const submit = (e) => {
    e.preventDefault()
    const v = validate()
    if (v) return setError(v)
    if (!editing && !isIncome && fin.confirmExpense) setConfirm(true); else save()
  }
  return (
    <>
      <Modal title={editing ? (isIncome ? 'আয় সম্পাদনা' : 'খরচ সম্পাদনা') : isIncome ? 'নতুন আয় যোগ করুন' : 'নতুন খরচ যোগ করুন'} onClose={busy ? undefined : onClose}>
        <form onSubmit={submit} noValidate>
          <ErrorBox>{error}</ErrorBox>
          <Field label="টাকার পরিমাণ *"><input className="input text-lg font-bold" inputMode="decimal" autoFocus value={f.amount} onChange={set('amount')} placeholder="0.00" /></Field>
          <Field label="অ্যাকাউন্ট *"><CustomSelect value={accountId} options={acc.options} onChange={(v) => setF({ ...f, accountId: v })} placeholder="অ্যাকাউন্ট" title="অ্যাকাউন্ট নির্বাচন" /></Field>
          <Field label={isIncome ? 'আয়ের ক্যাটাগরি *' : 'ক্যাটাগরি *'}>
            <SelectWithOther section="personal" fieldKey={`${type}_category`} options={base} value={f.categoryId} title={isIncome ? 'আয়ের ক্যাটাগরি' : 'খরচের ক্যাটাগরি'} placeholder="ক্যাটাগরি নির্বাচন করুন" onChange={(v, label) => setF({ ...f, categoryId: v, categoryName: label })} />
          </Field>
          <Field label="বিবরণ"><input className="input" value={f.description} onChange={set('description')} placeholder={isIncome ? 'যেমন: অক্টোবরের বেতন' : 'যেমন: দুপুরের খাবার'} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="তারিখ *"><input type="date" className="input" value={f.date} onChange={set('date')} /></Field>
            <Field label="সময়"><input type="time" className="input" value={f.time} onChange={set('time')} /></Field>
          </div>
          <Field label="পেমেন্ট মাধ্যম">
            <SelectWithOther section="payment" fieldKey="payment_method" options={PAYMENT_METHODS.map((m) => ({ value: m, label: m }))} value={f.paymentMethod} title="পেমেন্ট মাধ্যম" onChange={(v, label) => setF({ ...f, paymentMethod: label || v })} />
          </Field>
          <Field label="পেমেন্ট রেফারেন্স / Transaction ID"><input className="input" value={f.reference} onChange={set('reference')} /></Field>
          {fin.showNote && <Field label="নোট"><input className="input" value={f.note} onChange={set('note')} /></Field>}
          {fin.showReceipt && <ImagePicker value={f.receiptUrl} onChange={(u) => setF({ ...f, receiptUrl: u })} label="রসিদ / ছবি (ঐচ্ছিক)" />}
          <button type="submit" disabled={busy} className={`btn w-full ${isIncome ? 'btn-primary' : 'btn-danger'}`}>{busy ? 'সংরক্ষণ হচ্ছে…' : editing ? 'আপডেট করুন' : isIncome ? 'আয় সংরক্ষণ করুন' : 'খরচ সংরক্ষণ করুন'}</button>
        </form>
      </Modal>
      {confirm && <ConfirmModal title="খরচ সংরক্ষণ করবেন?" message={`${money(toNum(f.amount))} — ${f.categoryName}`} confirmText="সংরক্ষণ করুন" busy={busy} onClose={() => setConfirm(false)} onConfirm={save} />}
    </>
  )
}
