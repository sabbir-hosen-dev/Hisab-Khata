import { useRef, useState } from 'react'
import Modal from '../ui/Modal'
import { ErrorBox, Field } from '../ui/Form'
import ImagePicker from '../ui/ImagePicker'
import { useToast } from '../ui/Toast'
import { errMsg } from '../../services/firebase/guard'
import { PAYMENT_METHODS } from '../../constants/categories'
import { nowTimeStr, todayStr } from '../../utils/dates'
import { splitShares } from '../../utils/ledger'
import { toNum } from '../../utils/format'
import { newId } from '../../utils/id'

const TITLES = { deposit: 'ফান্ডে টাকা জমা', expense: 'নতুন গ্রুপ খরচ', settlement: 'Settlement (পরিশোধ)' }
const MODES = [['equal', 'সমান ভাগ'], ['selected', 'নির্বাচিত সদস্য'], ['custom', 'কাস্টম টাকা'], ['percent', 'শতকরা (%)']]

export default function GroupTxForm({ type, members, meId, preset, categories, onSave, onClose }) {
  const toast = useToast()
  const key = useRef(newId(type === 'deposit' ? 'GDEP' : type === 'expense' ? 'GEXP' : 'GSET'))
  const active = members.filter((m) => m.status === 'active')
  const ids = active.map((m) => m.userId)
  const [f, setF] = useState({
    amount: preset?.amount ?? '', paidBy: preset?.from || meId, toUid: preset?.to || ids.find((u) => u !== (preset?.from || meId)) || '',
    description: '', category: categories[0]?.id || '', date: todayStr(), time: nowTimeStr(), paymentMethod: 'Cash', reference: '', note: '', receiptUrl: '',
    mode: 'equal', useGroupPool: true, sel: ids, values: {},
  })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const name = (u) => active.find((m) => m.userId === u)?.name || 'সদস্য'
  const submit = async (e) => {
    e.preventDefault()
    const amount = toNum(f.amount)
    if (!(amount > 0)) return setError('টাকার পরিমাণ ০-এর বেশি হতে হবে।')
    setError('')
    try {
      const payload = { amount, paidBy: f.paidBy, description: f.description.trim(), date: f.date, time: f.time, paymentMethod: f.paymentMethod, reference: f.reference, note: f.note, receiptUrl: f.receiptUrl }
      if (type === 'settlement') payload.toUid = f.toUid
      if (type === 'expense') {
        const cat = categories.find((c) => c.id === f.category)
        const participants = f.mode === 'equal' ? ids : ids.filter((u) => f.sel.includes(u))
        Object.assign(payload, { category: f.category, categoryName: cat?.name || '', splitMode: f.mode, useGroupPool: f.useGroupPool, shares: splitShares(amount, participants, f.mode, f.values) })
        if (!payload.description) payload.description = cat?.name || 'গ্রুপ খরচ'
      }
      setBusy(true)
      await onSave(payload, key.current)
      toast.success('সংরক্ষিত হয়েছে')
      onClose()
    } catch (err) { setError(errMsg(err)); setBusy(false) }
  }
  const toggle = (u) => setF({ ...f, sel: f.sel.includes(u) ? f.sel.filter((x) => x !== u) : [...f.sel, u] })
  return (
    <Modal title={TITLES[type]} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <ErrorBox>{error}</ErrorBox>
        <Field label="টাকার পরিমাণ *"><input className="input text-lg font-bold" inputMode="decimal" autoFocus value={f.amount} onChange={set('amount')} placeholder="0.00" /></Field>
        <Field label={type === 'deposit' ? 'কে জমা দিয়েছেন' : type === 'settlement' ? 'কে পরিশোধ করছেন' : 'কে খরচ করেছেন (Paid By)'}>
          <select className="input" value={f.paidBy} onChange={set('paidBy')}>{active.map((m) => <option key={m.userId} value={m.userId}>{m.name}</option>)}</select>
        </Field>
        {type === 'settlement' && <Field label="কাকে দিচ্ছেন"><select className="input" value={f.toUid} onChange={set('toUid')}>{active.filter((m) => m.userId !== f.paidBy).map((m) => <option key={m.userId} value={m.userId}>{m.name}</option>)}</select></Field>}
        {type === 'expense' && (
          <>
            <Field label="ক্যাটাগরি"><select className="input" value={f.category} onChange={set('category')}>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
            <label className="mb-3 flex items-start gap-2 text-xs"><input type="checkbox" className="mt-0.5" checked={f.useGroupPool} onChange={(e) => setF({ ...f, useGroupPool: e.target.checked })} />প্রথমে গ্রুপের জমা ফান্ড থেকে খরচ হবে, বাকিটা Paid By-এর নিজের পকেট থেকে ধরা হবে</label>
            <Field label="খরচ বণ্টন পদ্ধতি"><select className="input" value={f.mode} onChange={set('mode')}>{MODES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Field>
            {f.mode !== 'equal' && (
              <div className="mb-3 space-y-2 rounded-xl bg-gray-50 p-3 dark:bg-gray-800/60">
                {active.map((m) => (
                  <div key={m.userId} className="flex items-center justify-between gap-2 text-xs">
                    <label className="flex items-center gap-2"><input type="checkbox" checked={f.sel.includes(m.userId)} onChange={() => toggle(m.userId)} />{m.name}</label>
                    {(f.mode === 'custom' || f.mode === 'percent') && f.sel.includes(m.userId) && <input className="input !w-24 !py-1.5" inputMode="decimal" placeholder={f.mode === 'percent' ? '%' : 'টাকা'} value={f.values[m.userId] ?? ''} onChange={(e) => setF({ ...f, values: { ...f.values, [m.userId]: e.target.value } })} />}
                  </div>
                ))}
              </div>
            )}
          </>
        )}
        <Field label="বিবরণ"><input className="input" value={f.description} onChange={set('description')} placeholder={type === 'deposit' ? 'যেমন: মাসিক ফান্ড' : type === 'expense' ? 'যেমন: বাজার খরচ' : 'যেমন: বিকাশে পাঠানো'} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="তারিখ"><input type="date" className="input" value={f.date} onChange={set('date')} /></Field>
          <Field label="পেমেন্ট মাধ্যম"><select className="input" value={f.paymentMethod} onChange={set('paymentMethod')}>{PAYMENT_METHODS.map((m) => <option key={m}>{m}</option>)}</select></Field>
        </div>
        <Field label="Transaction ID / রেফারেন্স (ঐচ্ছিক)"><input className="input" value={f.reference} onChange={set('reference')} /></Field>
        <Field label="নোট"><input className="input" value={f.note} onChange={set('note')} /></Field>
        <ImagePicker value={f.receiptUrl} onChange={(u) => setF({ ...f, receiptUrl: u })} label="রসিদ / প্রমাণ (ঐচ্ছিক)" />
        <p className="mb-3 text-[11px] text-gray-500">সংরক্ষণের পর এই এন্ট্রি স্থায়ী হবে। ভুল হলে Edit Request বা Reversal ব্যবহার করতে হবে।</p>
        <button type="submit" disabled={busy} className="btn btn-primary w-full">{busy ? 'সংরক্ষণ হচ্ছে…' : 'স্থায়ীভাবে সংরক্ষণ করুন'}</button>
      </form>
    </Modal>
  )
}
