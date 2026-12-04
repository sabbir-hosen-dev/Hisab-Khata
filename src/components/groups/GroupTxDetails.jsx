import { useState } from 'react'
import { Copy, Edit3, RotateCcw } from 'lucide-react'
import Modal from '../ui/Modal'
import { ErrorBox, Field } from '../ui/Form'
import { Badge } from '../ui/Feedback'
import { useToast } from '../ui/Toast'
import { useMoney } from '../../hooks/useMoney'
import { errMsg } from '../../services/firebase/guard'
import { fmtDate, fmtDateTime } from '../../utils/dates'

const TYPE = { deposit: 'জমা', expense: 'খরচ', settlement: 'Settlement', reversal: 'Reversal', revision: 'সংশোধন' }
const Row = ({ k, v }) => (v || v === 0 ? <div className="flex justify-between gap-4 border-b border-gray-100 py-2 text-xs dark:border-gray-800"><span className="shrink-0 text-gray-500">{k}</span><span className="break-all text-right font-medium">{v}</span></div> : null)

export default function GroupTxDetails({ entry, ledger, entries, nameOf, canReverse, archived, onReverse, onRequestEdit, onClose }) {
  const money = useMoney()
  const toast = useToast()
  const eff = ledger.effective[entry.id] || entry
  const reversed = ledger.reversed.has(entry.id)
  const tl = ledger.timeline[entry.id]
  const revisions = entries.filter((e) => e.type === 'revision' && e.revisionOf === entry.id)
  const reversal = entries.find((e) => e.type === 'reversal' && e.reversalOf === entry.id)
  const [mode, setMode] = useState(null)
  const [f, setF] = useState({ amount: eff.amount, description: eff.description || '', reason: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const real = ['deposit', 'expense', 'settlement'].includes(entry.type)
  const run = async (fn, ok) => { setError(''); setBusy(true); try { await fn(); toast.success(ok); onClose() } catch (e) { setError(errMsg(e)); setBusy(false) } }
  return (
    <Modal title="গ্রুপ লেনদেনের বিবরণ" onClose={onClose}>
      <div className="mb-3 rounded-2xl bg-gray-50 p-3 text-center dark:bg-gray-800/60">
        <div className="mb-1 flex justify-center gap-1.5"><Badge tone={entry.type === 'deposit' ? 'green' : entry.type === 'expense' ? 'red' : 'blue'}>{TYPE[entry.type]}</Badge>{reversed && <Badge tone="gray">বাতিল (Reversed)</Badge>}{revisions.length > 0 && <Badge tone="amber">সংশোধিত</Badge>}</div>
        <p className={`text-2xl font-bold ${reversed ? 'line-through opacity-60' : ''}`}>{money(eff.amount)}</p>
        <p className="mt-1 text-sm">{eff.description}</p>
      </div>
      <button type="button" onClick={() => navigator.clipboard?.writeText(entry.id).then(() => toast.success('ID কপি হয়েছে')).catch(() => {})} className="mb-1 flex w-full items-center justify-between text-xs"><span className="text-gray-500">Transaction ID</span><span className="flex items-center gap-1 font-mono">{entry.id}<Copy className="h-3 w-3" /></span></button>
      <Row k="Paid By" v={entry.paidBy && nameOf(entry.paidBy)} />
      {entry.type === 'settlement' && <Row k="গ্রহণকারী" v={nameOf(entry.toUid)} />}
      <Row k="যুক্ত করেছেন" v={nameOf(entry.createdBy)} />
      <Row k="ক্যাটাগরি" v={eff.categoryName} />
      <Row k="তারিখ" v={`${fmtDate(entry.date)} ${entry.time || ''}`} />
      <Row k="পেমেন্ট মাধ্যম" v={entry.paymentMethod} />
      <Row k="রেফারেন্স" v={entry.reference} />
      <Row k="নোট" v={entry.note} />
      {entry.reason && <Row k="কারণ" v={entry.reason} />}
      {eff.type === 'expense' && <Row k="গ্রুপ ফান্ড থেকে" v={money(eff.poolUsed || 0)} />}
      {tl && <><Row k="আগের গ্রুপ ব্যালেন্স" v={money(tl.before)} /><Row k="পরের গ্রুপ ব্যালেন্স" v={money(tl.after)} /></>}
      {eff.shares && Object.keys(eff.shares).length > 0 && <div className="py-2 text-xs"><p className="mb-1 text-gray-500">কার কত অংশ</p>{Object.entries(eff.shares).map(([u, v]) => <p key={u} className="flex justify-between"><span>{nameOf(u)}</span><b>{money(v)}</b></p>)}</div>}
      <Row k="তৈরি" v={fmtDateTime(entry.createdAt || entry.createdMs)} />
      {entry.receiptUrl && <a href={entry.receiptUrl} target="_blank" rel="noreferrer"><img src={entry.receiptUrl} alt="রসিদ" loading="lazy" className="mt-3 max-h-56 w-full rounded-xl object-cover" /></a>}
      {revisions.length > 0 && <div className="mt-3"><p className="mb-1 text-xs font-bold text-gray-500">সংশোধনের ইতিহাস (অডিট)</p>{revisions.map((r) => <p key={r.id} className="mb-1 rounded-lg bg-amber-50 p-2 text-[11px] dark:bg-amber-950/30">{money(r.previous?.amount)} → {money(r.amount)} • কারণ: {r.reason} • অনুমোদন: {nameOf(r.approvedBy)}</p>)}</div>}
      {reversal && <p className="mt-3 rounded-lg bg-gray-100 p-2 text-[11px] dark:bg-gray-800">বাতিল করেছেন {nameOf(reversal.createdBy)} • কারণ: {reversal.reason}</p>}
      <ErrorBox>{error}</ErrorBox>
      {real && !reversed && !archived && !mode && (
        <div className="mt-4 grid grid-cols-2 gap-2">
          {entry.type !== 'settlement' && <button type="button" className="btn btn-ghost" onClick={() => setMode('edit')}><Edit3 className="h-4 w-4" />এডিট অনুরোধ</button>}
          {canReverse && <button type="button" className={`btn btn-danger ${entry.type === 'settlement' ? 'col-span-2' : ''}`} onClick={() => setMode('reverse')}><RotateCcw className="h-4 w-4" />Reversal</button>}
        </div>
      )}
      {mode === 'edit' && (
        <div className="mt-4 border-t border-gray-100 pt-3 dark:border-gray-800">
          <Field label="সংশোধিত পরিমাণ"><input className="input" inputMode="decimal" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} /></Field>
          <Field label="সংশোধিত বিবরণ"><input className="input" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
          <Field label="সংশোধনের কারণ *"><input className="input" value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })} /></Field>
          <p className="mb-2 text-[11px] text-gray-500">Owner/Admin অনুমোদন করলে একটি নতুন সংশোধন এন্ট্রি যুক্ত হবে; মূল রেকর্ড অক্ষত থাকবে।</p>
          <button type="button" disabled={busy} className="btn btn-primary w-full" onClick={() => run(() => onRequestEdit(eff, f, f.reason), 'অনুরোধ পাঠানো হয়েছে')}>অনুরোধ পাঠান</button>
        </div>
      )}
      {mode === 'reverse' && (
        <div className="mt-4 border-t border-gray-100 pt-3 dark:border-gray-800">
          <Field label="বাতিলের কারণ *"><input className="input" value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })} /></Field>
          <p className="mb-2 text-[11px] text-gray-500">মূল রেকর্ড মুছবে না; একটি Reversal এন্ট্রি যুক্ত হয়ে হিসাব সমন্বয় হবে। এটি আবার পূর্বাবস্থায় ফেরানো যাবে না।</p>
          <button type="button" disabled={busy} className="btn btn-danger w-full" onClick={() => run(() => onReverse(entry, f.reason), 'Reversal সম্পন্ন হয়েছে')}>Reversal নিশ্চিত করুন</button>
        </div>
      )}
    </Modal>
  )
}
