import { useState } from 'react'
import { Archive, PiggyBank } from 'lucide-react'
import Modal from '../ui/Modal'
import { ErrorBox, Field } from '../ui/Form'
import { Badge, ProgressBar, Section } from '../ui/Feedback'
import { useToast } from '../ui/Toast'
import { useMoney } from '../../hooks/useMoney'
import { archiveGoal, createGoal, goalEntry } from '../../services/planning/planningService'
import { errMsg } from '../../services/firebase/guard'
import { goalSaved } from '../../utils/finance'
import { percent, toNum } from '../../utils/format'
import { fmtDate, todayStr } from '../../utils/dates'

function EntryModal({ uid, goal, mode, onClose }) {
  const toast = useToast()
  const [amount, setAmount] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (e) => {
    e.preventDefault()
    const a = toNum(amount)
    if (!(a > 0)) return setError('সঠিক পরিমাণ দিন।')
    setError(''); setBusy(true)
    try { await goalEntry(uid, goal, mode === 'withdraw' ? -a : a, todayStr()); toast.success(mode === 'withdraw' ? 'উত্তোলন সম্পন্ন' : 'সঞ্চয় জমা হয়েছে'); onClose() } catch (err) { setError(errMsg(err)) } finally { setBusy(false) }
  }
  return (
    <Modal title={`${goal.goalName} - ${mode === 'withdraw' ? 'উত্তোলন' : 'জমা'}`} onClose={onClose}>
      <form onSubmit={submit} noValidate><ErrorBox>{error}</ErrorBox>
        <Field label="পরিমাণ" hint="সঞ্চয় আয় হিসেবে গণনা হয় না; বর্তমান ব্যালেন্স থেকে আলাদা হয়ে যায়।"><input className="input text-lg font-bold" inputMode="decimal" autoFocus value={amount} onChange={(e) => setAmount(e.target.value)} /></Field>
        <button type="submit" disabled={busy} className="btn btn-primary w-full">{busy ? 'অপেক্ষা করুন…' : 'নিশ্চিত করুন'}</button></form>
    </Modal>
  )
}

export default function GoalsPanel({ uid, goals }) {
  const money = useMoney()
  const toast = useToast()
  const [f, setF] = useState({ goalName: '', targetAmount: '', targetDate: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [entry, setEntry] = useState(null)
  const visible = (goals || []).filter((g) => g.status !== 'archived')
  const submit = async (e) => {
    e.preventDefault(); setError(''); setBusy(true)
    try { await createGoal(uid, f); setF({ goalName: '', targetAmount: '', targetDate: '' }); toast.success('লক্ষ্য তৈরি হয়েছে') } catch (err) { setError(errMsg(err)) } finally { setBusy(false) }
  }
  return (
    <Section title="সঞ্চয়ের লক্ষ্য">
      <div className="card space-y-3 p-4">
        <form onSubmit={submit} className="grid gap-2 sm:grid-cols-4" noValidate>
          <input className="input sm:col-span-2" placeholder="লক্ষ্যের নাম (যেমন: জরুরি তহবিল)" value={f.goalName} onChange={(e) => setF({ ...f, goalName: e.target.value })} />
          <input className="input" inputMode="decimal" placeholder="লক্ষ্য পরিমাণ" value={f.targetAmount} onChange={(e) => setF({ ...f, targetAmount: e.target.value })} />
          <input type="date" className="input" value={f.targetDate} onChange={(e) => setF({ ...f, targetDate: e.target.value })} aria-label="লক্ষ্যের তারিখ" />
          <button type="submit" disabled={busy} className="btn btn-primary sm:col-span-4"><PiggyBank className="h-4 w-4" />লক্ষ্য তৈরি করুন</button>
        </form>
        <ErrorBox>{error}</ErrorBox>
        {visible.map((g) => {
          const saved = goalSaved(g)
          const pct = percent(saved, g.targetAmount)
          return (
            <div key={g.id} className="space-y-2 rounded-xl bg-gray-50 p-3 text-xs dark:bg-gray-800/60">
              <div className="flex items-center justify-between"><span className="text-sm font-bold">{g.goalName} {pct >= 100 && <Badge tone="green">পূর্ণ</Badge>}</span>
                <button type="button" onClick={() => archiveGoal(g.id).catch((e) => toast.error(errMsg(e)))} className="text-gray-400 hover:text-gray-700" aria-label="আর্কাইভ"><Archive className="h-4 w-4" /></button></div>
              <ProgressBar pct={pct} />
              <div className="flex justify-between text-[11px] text-gray-500"><span>জমা {money(saved)}</span><span>লক্ষ্য {money(g.targetAmount)} ({pct}%){g.targetDate ? ` • ${fmtDate(g.targetDate)}` : ''}</span></div>
              <div className="grid grid-cols-2 gap-2"><button type="button" className="btn btn-primary !py-1.5 text-xs" onClick={() => setEntry({ goal: g, mode: 'deposit' })}>+ জমা দিন</button><button type="button" className="btn btn-ghost !py-1.5 text-xs" onClick={() => setEntry({ goal: g, mode: 'withdraw' })} disabled={saved <= 0}>উত্তোলন</button></div>
            </div>
          )
        })}
        {!visible.length && <p className="text-center text-xs text-gray-400">এখনো কোনো সঞ্চয় লক্ষ্য নেই।</p>}
      </div>
      {entry && <EntryModal uid={uid} goal={entry.goal} mode={entry.mode} onClose={() => setEntry(null)} />}
    </Section>
  )
}
