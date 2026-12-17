import { useMemo, useRef, useState } from 'react'
import Modal from '../ui/Modal'
import { ErrorBox, Field, Segmented } from '../ui/Form'
import CustomSelect from '../ui/CustomSelect'
import SelectWithOther from '../ui/SelectWithOther'
import ImagePicker from '../ui/ImagePicker'
import { notify } from '../ui/toastApi'
import { api, errMsg } from '../../services/api'
import { invalidate } from '../../lib/query'
import { useMoney } from '../../hooks/useMoney'
import { EXPENSE_CATEGORIES, PAYMENT_METHODS } from '../../constants/categories'
import { isValidDateStr, nowTimeStr, todayStr } from '../../utils/dates'
import { newKey, round2, toNum } from '../../utils/format'
import { parseAmount } from '../../utils/validators'

export const TYPE_LABEL = { deposit: 'জমা (Deposit)', withdrawal: 'উত্তোলন (Withdrawal)', expense: 'গ্রুপ খরচ', refund: 'রিফান্ড', settlement: 'Settlement', adjustment: 'Adjustment' }
const MODES = [['equal', 'সমান ভাগ'], ['custom', 'কাস্টম টাকা'], ['percent', 'শতকরা (%)']]

// Mirrors the server's split rule so the user sees the exact shares before saving (the server re-validates everything).
export function previewShares(amount, mode, parts, values) {
  if (!parts.length || !(amount > 0)) return {}
  const out = {}
  if (mode === 'equal') {
    const each = Math.floor((amount / parts.length) * 100) / 100
    parts.forEach((u) => { out[u] = each }); out[parts[0]] = round2(out[parts[0]] + amount - each * parts.length)
  } else if (mode === 'percent') parts.forEach((u) => { out[u] = round2((amount * toNum(values[u])) / 100) })
  else parts.forEach((u) => { out[u] = round2(toNum(values[u])) })
  return out
}

export default function GroupTxForm({ type, group, members, summary, meId, isAdmin, preset, initial, onClose }) {
  const money = useMoney()
  const key = useRef(newKey('g'))
  const active = members.filter((m) => m.status === 'active')
  const ids = active.map((m) => m.userId)
  const wallet = summary?.wallet.balance ?? 0
  const [f, setF] = useState(() => ({
    amount: initial?.amount ?? preset?.amount ?? '', memberId: initial?.memberId || meId, paidBy: initial?.paidBy || meId, payerId: initial?.payerId || preset?.from || meId, receiverId: initial?.receiverId || preset?.to || ids.find((u) => u !== (preset?.from || meId)) || '',
    title: initial?.title || '', description: initial?.description || '', note: initial?.note || '', categoryId: initial?.categoryId || '', categoryName: initial?.categoryName || '', paymentMethod: initial?.paymentMethod || 'Cash',
    date: initial?.transactionDate || todayStr(), time: initial?.transactionTime || nowTimeStr(), receiptUrl: initial?.receiptUrl || '', source: initial?.paymentSource || 'wallet',
    mode: initial?.splitMode || group.defaultSplit || 'equal', sel: initial?.participants || ids, values: initial?.splitMode && initial.splitMode !== 'equal' ? Object.fromEntries(Object.entries(initial.shares || {}).map(([u, v]) => [u, initial.splitMode === 'percent' ? round2((v / initial.amount) * 100) : v])) : {}, direction: initial?.direction || 'plus',
  }))
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const memberOpts = active.map((m) => ({ value: m.userId, label: m.name }))
  const amount = toNum(f.amount)
  const split = type === 'expense' || type === 'refund'
  const parts = f.sel
  const shares = useMemo(() => previewShares(amount, f.mode, parts, f.values), [amount, f.mode, parts, f.values])
  const sumShares = round2(Object.values(shares).reduce((a, b) => a + b, 0))
  const maxSettle = type === 'settlement' && summary ? round2(Math.min(Math.max(0, -(summary.members[f.payerId]?.net || 0)), Math.max(0, summary.members[f.receiverId]?.net || 0))) : null
  const nameOf = (u) => active.find((m) => m.userId === u)?.name || 'সদস্য'

  const submit = async (e) => {
    e.preventDefault()
    const amt = parseAmount(f.amount)
    if (!amt.ok) return setError('সঠিক টাকার পরিমাণ দিন (০-এর বেশি)।')
    if (!isValidDateStr(f.date)) return setError('সঠিক তারিখ দিন।')
    const body = { type, amount: amt.value, transactionDate: f.date, transactionTime: f.time, description: f.description.trim(), note: f.note, receiptUrl: f.receiptUrl, paymentMethod: f.paymentMethod }
    if (['deposit', 'withdrawal', 'adjustment'].includes(type)) body.memberId = f.memberId
    if (type === 'withdrawal' && amount > wallet) return setError(`পর্যাপ্ত ওয়ালেট ব্যালেন্স নেই (আছে ${money(wallet)})।`)
    if (type === 'adjustment') { body.direction = f.direction; if (!body.description) return setError('Adjustment-এর কারণ লিখুন।') }
    if (type === 'settlement') {
      if (f.payerId === f.receiverId || !f.receiverId) return setError('ভিন্ন দুজন সদস্য নির্বাচন করুন।')
      if (maxSettle !== null && amount > maxSettle + 0.001) return setError(`বকেয়ার (${money(maxSettle)}) চেয়ে বেশি পরিশোধ করা যাবে না।`)
      body.payerId = f.payerId; body.receiverId = f.receiverId
    }
    if (split) {
      if (!parts.length) return setError('কমপক্ষে একজন সদস্য নির্বাচন করুন।')
      if (f.mode === 'percent' && Math.abs(parts.reduce((a, u) => a + toNum(f.values[u]), 0) - 100) > 0.01) return setError('শতকরা হারের যোগফল ১০০% হতে হবে।')
      if (f.mode === 'custom' && Math.abs(sumShares - amount) > 0.01) return setError(`ভাগের যোগফল (${money(sumShares)}) মোট টাকার (${money(amount)}) সমান হতে হবে।`)
      Object.assign(body, { participants: parts, splitMode: f.mode, values: f.mode === 'equal' ? undefined : f.values })
    }
    if (type === 'expense') {
      if (!f.title.trim()) return setError('খরচের শিরোনাম দিন।')
      if (f.source === 'wallet' && amount > wallet + 0.001 && !initial) return setError(`পর্যাপ্ত ওয়ালেট ব্যালেন্স নেই (আছে ${money(wallet)})। ব্যক্তিগত পকেট থেকে খরচ হিসেবে যোগ করুন।`)
      Object.assign(body, { title: f.title.trim(), categoryId: f.categoryId, categoryName: f.categoryName, paymentSource: f.source, ...(f.source === 'pocket' ? { paidBy: f.paidBy } : {}) })
    }
    setBusy(true); setError('')
    try {
      if (initial) await api.put(`/groups/${group._id}/transactions/${initial._id}`, body)
      else await api.post(`/groups/${group._id}/transactions`, { ...body, clientId: key.current })
      invalidate('group', 'dash', 'notif'); notify.success('সংরক্ষিত হয়েছে'); onClose()
    } catch (err) { if (err.code === 'DUPLICATE') { invalidate('group'); onClose(); return } setError(errMsg(err)); setBusy(false) }
  }
  const toggle = (u) => setF({ ...f, sel: f.sel.includes(u) ? f.sel.filter((x) => x !== u) : [...f.sel, u] })
  return (
    <Modal title={`${initial ? 'সম্পাদনা: ' : ''}${TYPE_LABEL[type]}`} onClose={busy ? undefined : onClose}>
      <form onSubmit={submit} noValidate>
        <ErrorBox>{error}</ErrorBox>
        {['expense', 'withdrawal'].includes(type) && <p className="mb-3 rounded-xl bg-brand-50 p-2.5 text-xs dark:bg-brand-900/20">বর্তমান গ্রুপ ওয়ালেট: <b>{money(wallet)}</b></p>}
        <Field label="টাকার পরিমাণ *"><input className="input text-lg font-bold" inputMode="decimal" autoFocus value={f.amount} onChange={set('amount')} placeholder="0.00" /></Field>
        {['deposit', 'withdrawal', 'adjustment'].includes(type) && <Field label={type === 'deposit' ? 'কে জমা দিয়েছেন' : type === 'withdrawal' ? 'কে তুলছেন' : 'কোন সদস্যের'}><CustomSelect value={f.memberId} options={memberOpts} onChange={(v) => setF({ ...f, memberId: v })} title="সদস্য" /></Field>}
        {type === 'adjustment' && <Field label="ধরন"><Segmented value={f.direction} onChange={(v) => setF({ ...f, direction: v })} options={[['plus', 'সদস্যের পাওনা বাড়ান'], ['minus', 'সদস্যের পাওনা কমান', 'danger']]} /></Field>}
        {type === 'settlement' && (
          <>
            <Field label="কে পরিশোধ করছেন"><CustomSelect value={f.payerId} options={memberOpts} onChange={(v) => setF({ ...f, payerId: v })} title="পরিশোধকারী" /></Field>
            <Field label="কে গ্রহণ করছেন"><CustomSelect value={f.receiverId} options={memberOpts.filter((o) => o.value !== f.payerId)} onChange={(v) => setF({ ...f, receiverId: v })} title="গ্রহণকারী" /></Field>
            {maxSettle !== null && <p className="mb-3 text-xs text-gray-500">{nameOf(f.payerId)} → {nameOf(f.receiverId)}: সর্বোচ্চ পরিশোধযোগ্য <b>{money(maxSettle)}</b>{maxSettle > 0 && <button type="button" className="ms-2 font-semibold text-brand-600" onClick={() => setF({ ...f, amount: String(maxSettle) })}>পুরোটা দিন</button>}</p>}
          </>
        )}
        {type === 'expense' && (
          <>
            <Field label="খরচের শিরোনাম *"><input className="input" value={f.title} onChange={set('title')} placeholder="যেমন: বাজার, বিদ্যুৎ বিল" /></Field>
            <Field label="ক্যাটাগরি"><SelectWithOther section="group" fieldKey="expense_category" options={EXPENSE_CATEGORIES.map((c) => ({ value: c.id, label: c.name, group: c.group }))} value={f.categoryId} title="খরচের ক্যাটাগরি" placeholder="ক্যাটাগরি নির্বাচন" onChange={(v, l) => setF({ ...f, categoryId: v, categoryName: l })} /></Field>
            <Field label="টাকা কোথা থেকে গেছে"><Segmented value={f.source} onChange={(v) => setF({ ...f, source: v })} options={[['wallet', 'গ্রুপ ওয়ালেট'], ['pocket', 'ব্যক্তিগত পকেট']]} /></Field>
            {f.source === 'pocket' ? <Field label="কে নিজের পকেট থেকে দিয়েছেন" hint="ওয়ালেট কমবে না; বাকি সদস্যদের কাছে তার পাওনা তৈরি হবে।"><CustomSelect value={f.paidBy} options={memberOpts} onChange={(v) => setF({ ...f, paidBy: v })} title="পরিশোধকারী" /></Field> : amount > wallet && <p className="mb-3 text-xs text-rose-600">ওয়ালেটে পর্যাপ্ত টাকা নেই।</p>}
          </>
        )}
        {split && (
          <>
            <Field label="ভাগের পদ্ধতি"><CustomSelect value={f.mode} options={MODES.map(([v, l]) => ({ value: v, label: l }))} onChange={(v) => setF({ ...f, mode: v })} title="ভাগের পদ্ধতি" /></Field>
            <div className="mb-3 space-y-2 rounded-xl bg-gray-50 p-3 dark:bg-gray-800/60">
              <p className="text-[11px] font-semibold text-gray-500">কারা অংশ নেবেন</p>
              {active.map((m) => (
                <div key={m.userId} className="flex items-center justify-between gap-2 text-xs">
                  <label className="flex items-center gap-2"><input type="checkbox" className="accent-emerald-600" checked={f.sel.includes(m.userId)} onChange={() => toggle(m.userId)} />{m.name}</label>
                  <span className="flex items-center gap-2">{f.mode !== 'equal' && f.sel.includes(m.userId) && <input className="input !w-20 !py-1.5" inputMode="decimal" placeholder={f.mode === 'percent' ? '%' : 'টাকা'} value={f.values[m.userId] ?? ''} onChange={(e) => setF({ ...f, values: { ...f.values, [m.userId]: e.target.value } })} />}<b className="w-16 text-end">{f.sel.includes(m.userId) ? money(shares[m.userId] || 0) : '—'}</b></span>
                </div>
              ))}
              <p className="text-[11px] text-gray-500">যোগফল: {money(sumShares)} / {money(amount)}</p>
            </div>
          </>
        )}
        {type !== 'expense' && <Field label={type === 'adjustment' ? 'কারণ *' : 'বিবরণ'}><input className="input" value={f.description} onChange={set('description')} /></Field>}
        <div className="grid grid-cols-2 gap-3"><Field label="তারিখ"><input type="date" className="input" value={f.date} onChange={set('date')} /></Field><Field label="সময়"><input type="time" className="input" value={f.time} onChange={set('time')} /></Field></div>
        {type !== 'adjustment' && <Field label="পেমেন্ট মাধ্যম"><SelectWithOther section="payment" fieldKey="payment_method" options={PAYMENT_METHODS.map((m) => ({ value: m, label: m }))} value={f.paymentMethod} title="পেমেন্ট মাধ্যম" onChange={(v, l) => setF({ ...f, paymentMethod: l || v })} /></Field>}
        <Field label="নোট"><input className="input" value={f.note} onChange={set('note')} /></Field>
        {type !== 'adjustment' && <ImagePicker value={f.receiptUrl} onChange={(u) => setF({ ...f, receiptUrl: u })} label="রসিদ / প্রমাণ (ঐচ্ছিক)" />}
        <button type="submit" disabled={busy || (type === 'adjustment' && !isAdmin)} className="btn btn-primary w-full">{busy ? 'সংরক্ষণ হচ্ছে…' : initial ? 'আপডেট করুন' : 'সংরক্ষণ করুন'}</button>
      </form>
    </Modal>
  )
}
