import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeftRight, Banknote, Landmark, Plus, Smartphone, Wallet } from 'lucide-react'
import Modal, { ConfirmModal } from '../ui/Modal'
import { ErrorBox, Field } from '../ui/Form'
import SelectWithOther from '../ui/SelectWithOther'
import { Badge, Empty, ErrorState, Skeleton } from '../ui/Feedback'
import { notify } from '../ui/toastApi'
import TransferForm from '../transactions/TransferForm'
import { api, errMsg } from '../../services/api'
import { invalidate } from '../../lib/query'
import { useAccounts } from '../../hooks/useData'
import { useMoney } from '../../hooks/useMoney'
import { newKey, toNum } from '../../utils/format'

const TYPES = [['cash', 'নগদ (Cash)'], ['bank', 'ব্যাংক'], ['bkash', 'বিকাশ'], ['nagad', 'নগদ (Nagad)'], ['rocket', 'রকেট'], ['wallet', 'ডিজিটাল ওয়ালেট']]
const ICON = { cash: Banknote, bank: Landmark, bkash: Smartphone, nagad: Smartphone, rocket: Smartphone, wallet: Wallet }

function AccountForm({ initial, onClose }) {
  const key = useRef(newKey('a'))
  const [f, setF] = useState({ name: initial?.name || '', type: initial?.type || 'cash', typeLabel: initial?.typeLabel || '', openingBalance: initial?.openingBalance ?? '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (e) => {
    e.preventDefault()
    if (!f.name.trim()) return setError('অ্যাকাউন্টের নাম দিন।')
    const rawBal = String(f.openingBalance ?? '').trim()
    if (rawBal && !/^-?(\d+\.?\d*|\.\d+)$/.test(rawBal)) return setError('সঠিক প্রারম্ভিক ব্যালেন্স দিন।')
    const bal = rawBal ? toNum(rawBal) : 0
    setBusy(true); setError('')
    const body = { name: f.name.trim(), type: f.type, typeLabel: f.type === 'custom' ? f.typeLabel : '', openingBalance: bal }
    try { if (initial) await api.patch(`/accounts/${initial._id}`, body); else await api.post('/accounts', { ...body, clientId: key.current }); invalidate('acc', 'dash'); notify.success('অ্যাকাউন্ট সংরক্ষিত হয়েছে'); onClose() } catch (err) { if (err.code === 'DUPLICATE') { invalidate('acc', 'dash'); onClose(); return } setError(errMsg(err)); setBusy(false) }
  }
  return (
    <Modal title={initial ? 'অ্যাকাউন্ট সম্পাদনা' : 'নতুন অ্যাকাউন্ট'} onClose={busy ? undefined : onClose}>
      <form onSubmit={submit} noValidate><ErrorBox>{error}</ErrorBox>
        <Field label="অ্যাকাউন্টের নাম *"><input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="যেমন: ব্যক্তিগত বিকাশ" /></Field>
        <Field label="অ্যাকাউন্টের ধরন">
          <SelectWithOther section="account" fieldKey="account_type" options={TYPES.map(([v, l]) => ({ value: v, label: l }))} value={f.type === 'custom' ? f.typeLabel : f.type} title="অ্যাকাউন্টের ধরন"
            onChange={(v, label) => (TYPES.some(([k]) => k === v) ? setF({ ...f, type: v, typeLabel: '' }) : setF({ ...f, type: 'custom', typeLabel: label }))} />
        </Field>
        <Field label="প্রারম্ভিক ব্যালেন্স" hint="শুরুতে এই অ্যাকাউন্টে যত টাকা ছিল (ঋণাত্মক হতে পারে)"><input className="input" inputMode="decimal" value={f.openingBalance} onChange={(e) => setF({ ...f, openingBalance: e.target.value.replace(/[^0-9.-]/g, '') })} /></Field>
        <button type="submit" disabled={busy} className="btn btn-primary w-full">{busy ? 'সংরক্ষণ হচ্ছে…' : 'সংরক্ষণ করুন'}</button>
      </form>
    </Modal>
  )
}

export default function AccountsPanel() {
  const money = useMoney()
  const q = useAccounts()
  const [form, setForm] = useState(null)
  const [transfer, setTransfer] = useState(null)
  const [confirm, setConfirm] = useState(null)
  const [busy, setBusy] = useState(false)
  if (q.error && !q.data) return <ErrorState error={q.error} onRetry={q.refetch} />
  if (q.loading) return <Skeleton rows={3} />
  const items = q.data?.items || []
  const toggle = async () => { setBusy(true); try { await api.post(`/accounts/${confirm._id}/${confirm.isArchived ? 'restore' : 'archive'}`); invalidate('acc', 'dash'); notify.success(confirm.isArchived ? 'অ্যাকাউন্ট সক্রিয় হয়েছে' : 'অ্যাকাউন্ট আর্কাইভ হয়েছে'); setConfirm(null) } catch (e) { notify.error(errMsg(e)) } finally { setBusy(false) } }
  return (
    <div className="space-y-3">
      <div className="card flex items-center justify-between p-4"><div><p className="text-xs text-gray-500">মোট ব্যালেন্স (সব সক্রিয় অ্যাকাউন্ট)</p><p className="text-2xl font-bold text-brand-600">{money(q.data?.totalBalance || 0)}</p></div>
        <div className="flex gap-2"><button type="button" className="btn btn-ghost !px-3" onClick={() => setTransfer({})} disabled={items.filter((a) => !a.isArchived).length < 2} aria-label="ট্রান্সফার"><ArrowLeftRight className="h-4 w-4" /></button><button type="button" className="btn btn-primary !px-3" onClick={() => setForm({})} aria-label="নতুন অ্যাকাউন্ট"><Plus className="h-4 w-4" /></button></div></div>
      {items.length === 0 ? <Empty text="কোনো অ্যাকাউন্ট নেই।" /> : items.map((a) => {
        const Icon = ICON[a.type] || Wallet
        return (
          <div key={a._id} className={`card p-4 ${a.isArchived ? 'opacity-60' : ''}`}>
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-900/30"><Icon className="h-5 w-5" /></span>
                <div className="min-w-0"><p className="truncate text-sm font-bold">{a.name} {a.isDefault && <Badge tone="green">ডিফল্ট</Badge>} {a.isArchived && <Badge>আর্কাইভ</Badge>}</p><p className="text-[11px] text-gray-500">{a.type === 'custom' ? a.typeLabel : TYPES.find(([k]) => k === a.type)?.[1]} • আয় {money(a.totalIncome)} • ব্যয় {money(a.totalExpense)}</p></div></div>
              <p className={`shrink-0 text-base font-bold ${a.currentBalance < 0 ? 'text-rose-600' : ''}`}>{money(a.currentBalance)}</p>
            </div>
            <div className="mt-3 flex flex-wrap gap-2 text-xs">
              <Link to={`/personal?tab=tx&account=${a._id}`} className="btn btn-ghost !px-3 !py-1.5 text-xs">লেনদেন দেখুন</Link>
              <button type="button" className="btn btn-ghost !px-3 !py-1.5 text-xs" onClick={() => setForm(a)}>সম্পাদনা</button>
              {!a.isArchived && <button type="button" className="btn btn-ghost !px-3 !py-1.5 text-xs" onClick={() => setTransfer({ from: a._id })}>ট্রান্সফার</button>}
              {!a.isDefault && <button type="button" className="btn btn-ghost !px-3 !py-1.5 text-xs" onClick={() => setConfirm(a)}>{a.isArchived ? 'সক্রিয় করুন' : 'আর্কাইভ'}</button>}
            </div>
          </div>
        )
      })}
      {form && <AccountForm initial={form._id ? form : null} onClose={() => setForm(null)} />}
      {transfer && <TransferForm fromId={transfer.from} onClose={() => setTransfer(null)} />}
      {confirm && <ConfirmModal title={confirm.isArchived ? 'অ্যাকাউন্ট সক্রিয় করবেন?' : 'অ্যাকাউন্ট আর্কাইভ করবেন?'} message={confirm.isArchived ? 'আবার লেনদেনে ব্যবহার করা যাবে।' : 'আর্কাইভ করলে নতুন লেনদেনে দেখাবে না, কিন্তু পুরোনো লেনদেন অক্ষত থাকবে।'} danger={!confirm.isArchived} busy={busy} onClose={() => setConfirm(null)} onConfirm={toggle} />}
    </div>
  )
}
