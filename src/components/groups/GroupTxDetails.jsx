import { useState } from 'react'
import { Copy, Edit3, Trash2 } from 'lucide-react'
import Modal from '../ui/Modal'
import { ErrorBox, Field } from '../ui/Form'
import { Badge } from '../ui/Feedback'
import { notify } from '../ui/toastApi'
import { api, errMsg } from '../../services/api'
import { invalidate } from '../../lib/query'
import { useMoney } from '../../hooks/useMoney'
import { fmtDate, fmtDateTime, fmtTime } from '../../utils/dates'
import { safeExternalUrl } from '../../utils/url'
import { TYPE_LABEL } from './GroupTxForm'

const Row = ({ k, v }) => (v ? <div className="flex justify-between gap-4 border-b border-gray-100 py-2 text-xs dark:border-gray-800"><span className="shrink-0 text-gray-500">{k}</span><span className="break-all text-end font-medium">{v}</span></div> : null)

export default function GroupTxDetails({ tx, group, nameOf, canManage, onEdit, onClose }) {
  const money = useMoney()
  const [voiding, setVoiding] = useState(false)
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const voided = tx.status === 'voided'
  const inflow = ['deposit', 'refund'].includes(tx.type)
  const void_ = async () => {
    if (reason.trim().length < 3) return setError('কারণ লিখুন (কমপক্ষে ৩ অক্ষর)।')
    setBusy(true); setError('')
    try { await api.del(`/groups/${group._id}/transactions/${tx._id}`, { reason: reason.trim() }); invalidate('group', 'dash'); notify.success('লেনদেন বাতিল হয়েছে (রেকর্ড সংরক্ষিত)'); onClose() } catch (e) { setError(errMsg(e)); setBusy(false) }
  }
  return (
    <Modal title="গ্রুপ লেনদেনের বিবরণ" onClose={busy ? undefined : onClose}>
      <div className="mb-3 rounded-2xl bg-gray-50 p-3 text-center dark:bg-gray-800/60">
        <div className="mb-1 flex justify-center gap-1.5"><Badge tone={inflow ? 'green' : tx.type === 'settlement' ? 'blue' : 'red'}>{TYPE_LABEL[tx.type]}</Badge>{voided && <Badge tone="gray">বাতিল</Badge>}{tx.history?.some((h) => h.action === 'edit') && <Badge tone="amber">সম্পাদিত</Badge>}</div>
        <p className={`text-2xl font-bold ${voided ? 'line-through opacity-60' : ''}`}>{money(tx.amount)}</p>
        <p className="mt-1 text-sm">{tx.title || tx.description}</p>
      </div>
      <button type="button" className="mb-1 flex w-full items-center justify-between text-xs" onClick={() => navigator.clipboard?.writeText(tx._id).then(() => notify.success('ID কপি হয়েছে')).catch(() => {})}><span className="text-gray-500">Transaction ID</span><span className="flex items-center gap-1 font-mono">{tx._id}<Copy className="h-3 w-3" /></span></button>
      <Row k="সদস্য" v={tx.memberId && nameOf(tx.memberId)} />
      <Row k="পরিশোধ (নিজের পকেট)" v={tx.paidBy && nameOf(tx.paidBy)} />
      <Row k="টাকার উৎস" v={tx.paymentSource && (tx.paymentSource === 'wallet' ? 'গ্রুপ ওয়ালেট' : 'ব্যক্তিগত পকেট')} />
      <Row k="পরিশোধকারী" v={tx.payerId && nameOf(tx.payerId)} />
      <Row k="গ্রহণকারী" v={tx.receiverId && nameOf(tx.receiverId)} />
      <Row k="Adjustment" v={tx.type === 'adjustment' && (tx.direction === 'minus' ? 'পাওনা কমানো' : 'পাওনা বাড়ানো')} />
      <Row k="ক্যাটাগরি" v={tx.categoryName} />
      <Row k="বিবরণ" v={tx.description !== tx.title ? tx.description : ''} />
      <Row k="তারিখ" v={`${fmtDate(tx.transactionDate)} ${fmtTime(tx.transactionTime)}`} />
      <Row k="পেমেন্ট মাধ্যম" v={tx.paymentMethod} />
      <Row k="নোট" v={tx.note} />
      <Row k="যুক্ত করেছেন" v={nameOf(tx.createdBy)} />
      <Row k="তৈরি" v={fmtDateTime(tx.createdAt)} />
      {tx.shares && Object.keys(tx.shares).length > 0 && <div className="py-2 text-xs"><p className="mb-1 text-gray-500">কার কত অংশ ({tx.splitMode === 'equal' ? 'সমান' : tx.splitMode === 'percent' ? 'শতকরা' : 'কাস্টম'})</p>{Object.entries(tx.shares).map(([u, v]) => <p key={u} className="flex justify-between"><span>{nameOf(u)}</span><b>{money(v)}</b></p>)}</div>}
      {safeExternalUrl(tx.receiptUrl) && <a href={safeExternalUrl(tx.receiptUrl)} target="_blank" rel="noopener noreferrer"><img src={safeExternalUrl(tx.receiptUrl)} alt="রসিদ" loading="lazy" className="mt-3 max-h-56 w-full rounded-xl object-cover" /></a>}
      {voided && <p className="mt-3 rounded-lg bg-gray-100 p-2 text-[11px] dark:bg-gray-800">বাতিল করেছেন {nameOf(tx.voidedBy)} • {fmtDateTime(tx.voidedAt)} • কারণ: {tx.voidReason}</p>}
      {tx.history?.length > 0 && <div className="mt-3"><p className="mb-1 text-xs font-bold text-gray-500">পরিবর্তনের ইতিহাস (অডিট)</p>{tx.history.map((h, i) => <p key={i} className="mb-1 rounded-lg bg-amber-50 p-2 text-[11px] dark:bg-amber-950/30">{h.action === 'void' ? `বাতিল • ${h.reason}` : `সম্পাদনা • আগে ${money(h.before?.amount)}`} • {nameOf(h.by)} • {fmtDateTime(h.at)}</p>)}</div>}
      <ErrorBox>{error}</ErrorBox>
      {canManage && !voided && !voiding && (
        <div className="mt-4 grid grid-cols-2 gap-2"><button type="button" className="btn btn-ghost" onClick={onEdit}><Edit3 className="h-4 w-4" />সম্পাদনা</button><button type="button" className="btn btn-danger" onClick={() => setVoiding(true)}><Trash2 className="h-4 w-4" />বাতিল করুন</button></div>
      )}
      {voiding && (
        <div className="mt-4 border-t border-gray-100 pt-3 dark:border-gray-800">
          <Field label="বাতিলের কারণ *" hint="রেকর্ড মুছবে না; শুধু সব হিসাব থেকে বাদ পড়বে এবং ইতিহাসে থাকবে।"><input className="input" autoFocus value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
          <div className="grid grid-cols-2 gap-2"><button type="button" className="btn btn-ghost" onClick={() => setVoiding(false)} disabled={busy}>ফিরে যান</button><button type="button" className="btn btn-danger" onClick={void_} disabled={busy}>{busy ? 'অপেক্ষা করুন…' : 'নিশ্চিত করুন'}</button></div>
        </div>
      )}
    </Modal>
  )
}
