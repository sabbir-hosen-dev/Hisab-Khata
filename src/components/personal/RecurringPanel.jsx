import { useState } from 'react'
import { Pause, Play, Trash2 } from 'lucide-react'
import { ConfirmModal } from '../ui/Modal'
import { ErrorBox, Segmented } from '../ui/Form'
import { Badge, Section } from '../ui/Feedback'
import { useToast } from '../ui/Toast'
import { useMoney } from '../../hooks/useMoney'
import { createRecurring, removeRecurring, toggleRecurring } from '../../services/planning/planningService'
import { errMsg } from '../../services/firebase/guard'
import { fmtDate, todayStr } from '../../utils/dates'

const FREQ = { daily: 'প্রতিদিন', weekly: 'সাপ্তাহিক', monthly: 'মাসিক', yearly: 'বার্ষিক' }
export default function RecurringPanel({ uid, rules, cats }) {
  const money = useMoney()
  const toast = useToast()
  const [f, setF] = useState({ type: 'expense', amount: '', category: cats.expense[0].id, description: '', frequency: 'monthly', nextDueDate: todayStr() })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [del, setDel] = useState(null)
  const list = f.type === 'income' ? cats.income : cats.expense
  const submit = async (e) => {
    e.preventDefault(); setError(''); setBusy(true)
    try {
      const c = list.find((x) => x.id === f.category)
      await createRecurring(uid, { ...f, categoryName: c?.name || '' })
      setF({ ...f, amount: '', description: '' }); toast.success('নিয়মিত লেনদেন তৈরি হয়েছে')
    } catch (err) { setError(errMsg(err)) } finally { setBusy(false) }
  }
  return (
    <Section title="নিয়মিত লেনদেন (Recurring)">
      <div className="card space-y-3 p-4">
        <p className="text-[11px] text-gray-500">নির্ধারিত তারিখে অ্যাপ খুললে রিমাইন্ডার দেখাবে; আপনি নিশ্চিত করলে তবেই লেনদেন যুক্ত হবে (ডুপ্লিকেট হবে না)।</p>
        <form onSubmit={submit} className="space-y-2" noValidate>
          <Segmented value={f.type} onChange={(t) => setF({ ...f, type: t, category: (t === 'income' ? cats.income : cats.expense)[0].id })} options={[['expense', 'ব্যয়', 'danger'], ['income', 'আয়']]} />
          <div className="grid grid-cols-2 gap-2">
            <input className="input col-span-2" placeholder="বিবরণ (যেমন: বাসা ভাড়া)" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
            <input className="input" inputMode="decimal" placeholder="পরিমাণ" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} />
            <select className="input" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}>{list.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
            <select className="input" value={f.frequency} onChange={(e) => setF({ ...f, frequency: e.target.value })}>{Object.entries(FREQ).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
            <input type="date" className="input" value={f.nextDueDate} onChange={(e) => setF({ ...f, nextDueDate: e.target.value })} aria-label="প্রথম তারিখ" />
          </div>
          <ErrorBox>{error}</ErrorBox>
          <button type="submit" disabled={busy} className="btn btn-primary w-full">যুক্ত করুন</button>
        </form>
        {(rules || []).map((r) => (
          <div key={r.id} className="flex items-center justify-between gap-2 rounded-xl bg-gray-50 p-3 text-xs dark:bg-gray-800/60">
            <div className="min-w-0"><p className="truncate font-semibold">{r.description} {!r.active && <Badge tone="gray">বিরতি</Badge>}</p><p className="text-gray-500">{FREQ[r.frequency]} • পরবর্তী {fmtDate(r.nextDueDate)} • {r.type === 'income' ? '+' : '-'}{money(r.amount)}</p></div>
            <div className="flex gap-2">
              <button type="button" aria-label={r.active ? 'বিরতি' : 'চালু'} onClick={() => toggleRecurring(r).catch((e) => toast.error(errMsg(e)))} className="text-gray-500">{r.active ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}</button>
              <button type="button" aria-label="মুছুন" onClick={() => setDel(r)} className="text-gray-400 hover:text-rose-600"><Trash2 className="h-4 w-4" /></button>
            </div>
          </div>
        ))}
      </div>
      {del && <ConfirmModal title="নিয়মিত লেনদেন মুছবেন?" message="আগে যুক্ত হওয়া লেনদেন অপরিবর্তিত থাকবে।" danger confirmText="মুছুন" onClose={() => setDel(null)} onConfirm={async () => { try { await removeRecurring(del.id); setDel(null) } catch (e) { toast.error(errMsg(e)) } }} />}
    </Section>
  )
}
