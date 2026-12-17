import { useRef, useState } from 'react'
import Modal from '../ui/Modal'
import { ErrorBox, Field } from '../ui/Form'
import CustomSelect from '../ui/CustomSelect'
import { notify } from '../ui/toastApi'
import { api, errMsg } from '../../services/api'
import { invalidate } from '../../lib/query'
import { useAccountOptions } from '../../hooks/useData'
import { isValidDateStr, nowTimeStr, todayStr } from '../../utils/dates'
import { newKey } from '../../utils/format'
import { parseAmount } from '../../utils/validators'

// Moves money between your own accounts. A transfer is never counted as income or expense.
export default function TransferForm({ fromId, onClose }) {
  const acc = useAccountOptions()
  const key = useRef(newKey('x'))
  const [f, setF] = useState({ from: fromId || '', to: '', amount: '', date: todayStr(), note: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (e) => {
    e.preventDefault()
    if (!f.from || !f.to) return setError('দুটি অ্যাকাউন্ট নির্বাচন করুন।')
    if (f.from === f.to) return setError('একই অ্যাকাউন্টে ট্রান্সফার করা যাবে না।')
    const amt = parseAmount(f.amount)
    if (!amt.ok) return setError('সঠিক টাকার পরিমাণ দিন (০-এর বেশি)।')
    if (!isValidDateStr(f.date)) return setError('সঠিক তারিখ দিন।')
    setBusy(true); setError('')
    try {
      await api.post('/accounts/transfer', { clientId: key.current, fromAccountId: f.from, toAccountId: f.to, amount: amt.value, date: f.date, time: nowTimeStr(), note: f.note })
      invalidate('acc', 'tx', 'dash'); notify.success('ট্রান্সফার সম্পন্ন হয়েছে'); onClose()
    } catch (err) { setError(errMsg(err)); setBusy(false) }
  }
  return (
    <Modal title="অ্যাকাউন্টের মধ্যে ট্রান্সফার" onClose={busy ? undefined : onClose}>
      <form onSubmit={submit} noValidate>
        <ErrorBox>{error}</ErrorBox>
        <Field label="যে অ্যাকাউন্ট থেকে"><CustomSelect value={f.from} options={acc.options} onChange={(v) => setF({ ...f, from: v })} placeholder="অ্যাকাউন্ট" /></Field>
        <Field label="যে অ্যাকাউন্টে"><CustomSelect value={f.to} options={acc.options.filter((o) => o.value !== f.from)} onChange={(v) => setF({ ...f, to: v })} placeholder="অ্যাকাউন্ট" /></Field>
        <Field label="টাকার পরিমাণ *"><input className="input text-lg font-bold" inputMode="decimal" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} /></Field>
        <Field label="তারিখ"><input type="date" className="input" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field>
        <Field label="নোট"><input className="input" value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></Field>
        <button type="submit" disabled={busy} className="btn btn-primary w-full">{busy ? 'অপেক্ষা করুন…' : 'ট্রান্সফার করুন'}</button>
      </form>
    </Modal>
  )
}
