import { useRef, useState } from 'react'
import { AlertTriangle, Archive, Pause, PiggyBank, Play, Trash2 } from 'lucide-react'
import Modal, { ConfirmModal } from '../ui/Modal'
import { ErrorBox, Field, Segmented } from '../ui/Form'
import CustomSelect from '../ui/CustomSelect'
import SelectWithOther from '../ui/SelectWithOther'
import { Badge, ErrorState, ProgressBar, Section } from '../ui/Feedback'
import { notify } from '../ui/toastApi'
import { api, errMsg } from '../../services/api'
import { invalidate, useQuery } from '../../lib/query'
import { useMoney } from '../../hooks/useMoney'
import { useAccountOptions, categoryOptions } from '../../hooks/useData'
import { fmtDate, isValidDateStr, monthKey, todayStr, addDays } from '../../utils/dates'
import { newKey } from '../../utils/format'
import { parseAmount } from '../../utils/validators'

const refresh = () => invalidate('plan', 'dash', 'notif')
const FREQ = [['daily', 'প্রতিদিন'], ['weekly', 'সাপ্তাহিক'], ['monthly', 'মাসিক'], ['yearly', 'বার্ষিক'], ['custom', 'কাস্টম (দিন)']]

function Budgets() {
  const money = useMoney()
  const q = useQuery(['plan', 'budgets'], () => api.get('/budgets'))
  const [f, setF] = useState({ scope: 'all', label: 'মোট বাজেট', periodType: 'month', month: monthKey(todayStr()), from: todayStr(), to: addDays(todayStr(), 6), limit: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (e) => {
    e.preventDefault()
    const amt = parseAmount(f.limit)
    if (!amt.ok) return setError('বাজেটের সীমা ০-এর বেশি হতে হবে।')
    if (f.periodType !== 'month' && f.from > f.to) return setError('শুরুর তারিখ শেষ তারিখের আগে হতে হবে।')
    setBusy(true); setError('')
    try { await api.put('/budgets', { scope: f.scope, label: f.label, periodType: f.periodType, ...(f.periodType === 'month' ? { month: f.month } : { from: f.from, to: f.to }), limit: amt.value }); refresh(); notify.success('বাজেট সংরক্ষিত হয়েছে'); setF({ ...f, limit: '' }) } catch (err) { setError(errMsg(err)) } finally { setBusy(false) }
  }
  return (
    <Section title="বাজেট">
      <div className="card space-y-3 p-4">
        <form onSubmit={submit} className="space-y-2" noValidate>
          <SelectWithOther section="personal" fieldKey="expense_category" hideOther options={[{ value: 'all', label: 'মোট বাজেট (সব খরচ)' }, ...categoryOptions('expense')]} value={f.scope} title="বাজেট ক্যাটাগরি" onChange={(v, label) => setF({ ...f, scope: v, label: v === 'all' ? 'মোট বাজেট' : label })} />
          <CustomSelect value={f.periodType} title="সময়কাল" options={[{ value: 'month', label: 'মাসিক' }, { value: 'week', label: 'সাপ্তাহিক' }, { value: 'custom', label: 'কাস্টম সময়কাল' }]} onChange={(v) => setF({ ...f, periodType: v, to: v === 'week' ? addDays(f.from, 6) : f.to })} />
          {f.periodType === 'month' ? <input type="month" className="input" value={f.month} onChange={(e) => setF({ ...f, month: e.target.value })} /> : (
            <div className="grid grid-cols-2 gap-2"><input type="date" className="input" value={f.from} onChange={(e) => setF({ ...f, from: e.target.value, to: f.periodType === 'week' ? addDays(e.target.value, 6) : f.to })} /><input type="date" className="input" value={f.to} disabled={f.periodType === 'week'} onChange={(e) => setF({ ...f, to: e.target.value })} /></div>
          )}
          <div className="flex gap-2"><input className="input" inputMode="decimal" placeholder="সীমা (টাকা)" value={f.limit} onChange={(e) => setF({ ...f, limit: e.target.value })} /><button type="submit" disabled={busy} className="btn btn-primary">সেট</button></div>
          <ErrorBox>{error}</ErrorBox>
        </form>
        {q.error && !q.data ? <ErrorState error={q.error} onRetry={q.refetch} /> : (q.data?.items || []).length === 0 && <p className="text-center text-xs text-gray-400">কোনো বাজেট সেট করা নেই।</p>}
        {(q.data?.items || []).map((b) => {
          const over = b.spent > b.limit
          const warn = !over && b.pct >= 80
          return (
            <div key={b._id} className="space-y-1 text-xs">
              <div className="flex items-center justify-between font-medium"><span>{b.label} <span className="text-[10px] text-gray-400">({fmtDate(b.from)} – {fmtDate(b.to)})</span></span>
                <span className="flex items-center gap-2">{money(b.spent)} / {money(b.limit)} ({b.pct}%)<button type="button" aria-label="বাজেট মুছুন" className="text-gray-400 hover:text-rose-600" onClick={async () => { try { await api.del(`/budgets/${encodeURIComponent(b._id)}`); refresh() } catch (e) { notify.error(errMsg(e)) } }}><Trash2 className="h-3.5 w-3.5" /></button></span></div>
              <ProgressBar pct={b.pct} tone={over ? 'danger' : warn ? 'warn' : undefined} />
              {(warn || over) && <p className={`flex items-center gap-1 text-[11px] ${over ? 'text-rose-600' : 'text-amber-600'}`}><AlertTriangle className="h-3.5 w-3.5" />{over ? 'বাজেট সীমা অতিক্রম করেছে!' : 'সতর্কতা: ৮০% বাজেট ব্যবহৃত হয়েছে।'}</p>}
              {!over && <p className="text-[11px] text-gray-500">বাকি {money(b.remaining)}</p>}
            </div>
          )
        })}
      </div>
    </Section>
  )
}

function GoalEntry({ goal, mode, onClose }) {
  const key = useRef(newKey('ge'))
  const [amount, setAmount] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (e) => {
    e.preventDefault()
    const amt = parseAmount(amount)
    if (!amt.ok) return setError('সঠিক পরিমাণ দিন।')
    setBusy(true); setError('')
    try { await api.post(`/goals/${goal._id}/entries`, { clientId: key.current, kind: mode, amount: amt.value, date: todayStr() }); refresh(); notify.success(mode === 'withdraw' ? 'উত্তোলন সম্পন্ন' : 'সঞ্চয় জমা হয়েছে'); onClose() } catch (err) { setError(errMsg(err)); setBusy(false) }
  }
  return (
    <Modal title={`${goal.name} - ${mode === 'withdraw' ? 'উত্তোলন' : 'জমা'}`} onClose={busy ? undefined : onClose}>
      <form onSubmit={submit} noValidate><ErrorBox>{error}</ErrorBox>
        <Field label="পরিমাণ" hint="সঞ্চয় আয়/ব্যয় নয়; এটি শুধু আপনার ব্যালেন্স থেকে আলাদা করে রাখা হয়।"><input className="input text-lg font-bold" inputMode="decimal" autoFocus value={amount} onChange={(e) => setAmount(e.target.value)} /></Field>
        <button type="submit" disabled={busy} className="btn btn-primary w-full">{busy ? 'অপেক্ষা করুন…' : 'নিশ্চিত করুন'}</button></form>
    </Modal>
  )
}
function Goals() {
  const money = useMoney()
  const key = useRef(newKey('g'))
  const q = useQuery(['plan', 'goals'], () => api.get('/goals'))
  const [f, setF] = useState({ name: '', targetAmount: '', targetDate: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [entry, setEntry] = useState(null)
  const visible = (q.data?.items || []).filter((g) => g.status !== 'archived')
  const submit = async (e) => {
    e.preventDefault()
    const amt = parseAmount(f.targetAmount)
    if (!f.name.trim() || !amt.ok) return setError('লক্ষ্যের নাম ও সঠিক পরিমাণ দিন।')
    setBusy(true); setError('')
    try { await api.post('/goals', { clientId: key.current, name: f.name.trim(), targetAmount: amt.value, targetDate: f.targetDate }); key.current = newKey('g'); refresh(); notify.success('লক্ষ্য তৈরি হয়েছে'); setF({ name: '', targetAmount: '', targetDate: '' }) } catch (err) { setError(errMsg(err)) } finally { setBusy(false) }
  }
  return (
    <Section title="সঞ্চয়ের লক্ষ্য">
      <div className="card space-y-3 p-4">
        <form onSubmit={submit} className="grid gap-2 sm:grid-cols-4" noValidate>
          <input className="input sm:col-span-2" placeholder="লক্ষ্যের নাম" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
          <input className="input" inputMode="decimal" placeholder="লক্ষ্য পরিমাণ" value={f.targetAmount} onChange={(e) => setF({ ...f, targetAmount: e.target.value })} />
          <input type="date" className="input" value={f.targetDate} onChange={(e) => setF({ ...f, targetDate: e.target.value })} aria-label="লক্ষ্যের তারিখ" />
          <button type="submit" disabled={busy} className="btn btn-primary sm:col-span-4"><PiggyBank className="h-4 w-4" />{busy ? "তৈরি হচ্ছে…" : "লক্ষ্য তৈরি করুন"}</button>
        </form>
        <ErrorBox>{error}</ErrorBox>
        {visible.map((g) => (
          <div key={g._id} className="space-y-2 rounded-xl bg-gray-50 p-3 text-xs dark:bg-gray-800/60">
            <div className="flex items-center justify-between"><span className="text-sm font-bold">{g.name} {g.pct >= 100 && <Badge tone="green">পূর্ণ</Badge>}</span><button type="button" aria-label="আর্কাইভ" className="text-gray-400 hover:text-gray-700" onClick={async () => { try { await api.post(`/goals/${g._id}/archive`); refresh() } catch (e) { notify.error(errMsg(e)) } }}><Archive className="h-4 w-4" /></button></div>
            <ProgressBar pct={g.pct} />
            <div className="flex justify-between text-[11px] text-gray-500"><span>জমা {money(g.saved)}</span><span>লক্ষ্য {money(g.targetAmount)} ({g.pct}%){g.targetDate ? ` • ${fmtDate(g.targetDate)}` : ''}</span></div>
            <div className="grid grid-cols-2 gap-2"><button type="button" className="btn btn-primary !py-1.5 text-xs" onClick={() => setEntry({ goal: g, mode: 'deposit' })}>+ জমা দিন</button><button type="button" className="btn btn-ghost !py-1.5 text-xs" disabled={g.saved <= 0} onClick={() => setEntry({ goal: g, mode: 'withdraw' })}>উত্তোলন</button></div>
          </div>
        ))}
        {q.error && !q.data ? <ErrorState error={q.error} onRetry={q.refetch} /> : !visible.length && <p className="text-center text-xs text-gray-400">এখনো কোনো সঞ্চয় লক্ষ্য নেই।</p>}
      </div>
      {entry && <GoalEntry goal={entry.goal} mode={entry.mode} onClose={() => setEntry(null)} />}
    </Section>
  )
}

function Recurring() {
  const money = useMoney()
  const acc = useAccountOptions()
  const q = useQuery(['plan', 'recurring'], () => api.get('/recurring'))
  const key = useRef(newKey('rc'))
  const [f, setF] = useState({ type: 'expense', amount: '', accountId: '', categoryId: '', categoryName: '', description: '', frequency: 'monthly', intervalDays: '7', nextDueDate: todayStr() })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [delBusy, setDelBusy] = useState(false)
  const [del, setDel] = useState(null)
  const accountId = f.accountId || acc.items[0]?._id || ''
  const submit = async (e) => {
    e.preventDefault()
    const amt = parseAmount(f.amount)
    if (!f.description.trim() || !amt.ok || !f.categoryId || !accountId) return setError('বিবরণ, সঠিক পরিমাণ, অ্যাকাউন্ট ও ক্যাটাগরি দিন।')
    if (!isValidDateStr(f.nextDueDate)) return setError('সঠিক তারিখ দিন।')
    const days = Number(f.intervalDays)
    if (f.frequency === 'custom' && (!Number.isInteger(days) || days < 1 || days > 3650)) return setError('কত দিন পর পর তা ১ থেকে ৩৬৫০-এর মধ্যে হতে হবে।')
    setBusy(true); setError('')
    try { await api.post('/recurring', { clientId: key.current, type: f.type, amount: amt.value, accountId, categoryId: f.categoryId, categoryName: f.categoryName, description: f.description.trim(), frequency: f.frequency, ...(f.frequency === 'custom' ? { intervalDays: days } : {}), nextDueDate: f.nextDueDate }); key.current = newKey('rc'); refresh(); notify.success('নিয়মিত লেনদেন তৈরি হয়েছে'); setF({ ...f, amount: '', description: '' }) } catch (err) { setError(errMsg(err)) } finally { setBusy(false) }
  }
  const toggle = async (r) => { try { await api.patch(`/recurring/${r._id}`, { active: !r.active }); refresh() } catch (e) { notify.error(errMsg(e)) } }
  return (
    <Section title="নিয়মিত লেনদেন">
      <div className="card space-y-3 p-4">
        <p className="text-[11px] text-gray-500">নির্ধারিত তারিখে অ্যাপ খুললে হোমে রিমাইন্ডার দেখাবে; আপনি নিশ্চিত করলে তবেই লেনদেন যুক্ত হবে (একই তারিখে ডুপ্লিকেট হবে না)।</p>
        <form onSubmit={submit} className="space-y-2" noValidate>
          <Segmented value={f.type} onChange={(t) => setF({ ...f, type: t, categoryId: '', categoryName: '' })} options={[['expense', 'ব্যয়', 'danger'], ['income', 'আয়']]} />
          <input className="input" placeholder="বিবরণ (যেমন: বাসা ভাড়া)" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
          <div className="grid grid-cols-2 gap-2">
            <input className="input" inputMode="decimal" placeholder="পরিমাণ" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} />
            <CustomSelect value={accountId} options={acc.options} onChange={(v) => setF({ ...f, accountId: v })} placeholder="অ্যাকাউন্ট" title="অ্যাকাউন্ট" />
          </div>
          <SelectWithOther section="personal" fieldKey={`${f.type}_category`} options={categoryOptions(f.type)} value={f.categoryId} title="ক্যাটাগরি" placeholder="ক্যাটাগরি" onChange={(v, l) => setF({ ...f, categoryId: v, categoryName: l })} />
          <div className="grid grid-cols-2 gap-2">
            <CustomSelect value={f.frequency} options={FREQ.map(([v, l]) => ({ value: v, label: l }))} onChange={(v) => setF({ ...f, frequency: v })} title="পুনরাবৃত্তি" />
            {f.frequency === 'custom' ? <input className="input" inputMode="numeric" placeholder="কত দিন পর পর" value={f.intervalDays} onChange={(e) => setF({ ...f, intervalDays: e.target.value.replace(/\D/g, '') })} /> : <input type="date" className="input" value={f.nextDueDate} onChange={(e) => setF({ ...f, nextDueDate: e.target.value })} aria-label="প্রথম তারিখ" />}
          </div>
          {f.frequency === 'custom' && <input type="date" className="input" value={f.nextDueDate} onChange={(e) => setF({ ...f, nextDueDate: e.target.value })} aria-label="প্রথম তারিখ" />}
          <ErrorBox>{error}</ErrorBox>
          <button type="submit" disabled={busy} className="btn btn-primary w-full">{busy ? "যুক্ত হচ্ছে…" : "যুক্ত করুন"}</button>
        </form>
        {q.error && !q.data ? <ErrorState error={q.error} onRetry={q.refetch} /> : (q.data?.items || []).map((r) => (
          <div key={r._id} className="flex items-center justify-between gap-2 rounded-xl bg-gray-50 p-3 text-xs dark:bg-gray-800/60">
            <div className="min-w-0"><p className="truncate font-semibold">{r.description} {!r.active && <Badge>বিরতি</Badge>} {r.due && <Badge tone="amber">ডিউ</Badge>}</p><p className="text-gray-500">{FREQ.find(([k]) => k === r.frequency)?.[1]}{r.frequency === 'custom' ? ` (${r.intervalDays} দিন)` : ''} • পরবর্তী {fmtDate(r.nextDueDate)} • {r.type === 'income' ? '+' : '-'}{money(r.amount)}</p></div>
            <div className="flex gap-3"><button type="button" aria-label={r.active ? 'বিরতি' : 'চালু'} onClick={() => toggle(r)} className="text-gray-500">{r.active ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}</button><button type="button" aria-label="মুছুন" onClick={() => setDel(r)} className="text-gray-400 hover:text-rose-600"><Trash2 className="h-4 w-4" /></button></div>
          </div>
        ))}
      </div>
      {del && <ConfirmModal title="নিয়মিত লেনদেন মুছবেন?" message="আগে যুক্ত হওয়া লেনদেন অপরিবর্তিত থাকবে।" danger confirmText="মুছুন" busy={delBusy} onClose={() => setDel(null)} onConfirm={async () => { setDelBusy(true); try { await api.del(`/recurring/${del._id}`); refresh(); setDel(null) } catch (e) { notify.error(errMsg(e)) } finally { setDelBusy(false) } }} />}
    </Section>
  )
}
export default function PlanPanel() { return (<><Budgets /><Goals /><Recurring /></>) }
