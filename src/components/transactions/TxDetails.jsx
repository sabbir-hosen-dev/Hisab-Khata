import { useState } from 'react'
import { Check, Copy, CopyPlus, Edit3, RotateCcw, Share2, Trash2 } from 'lucide-react'
import Modal, { ConfirmModal } from '../ui/Modal'
import { notify } from '../ui/toastApi'
import { api, errMsg } from '../../services/api'
import { invalidate } from '../../lib/query'
import { useMoney } from '../../hooks/useMoney'
import { fmtDate, fmtDateTime, fmtTime } from '../../utils/dates'
import { safeExternalUrl } from '../../utils/url'
import TxForm from './TxForm'

const Row = ({ k, v }) => (v ? <div className="flex justify-between gap-4 border-b border-gray-100 py-2 text-xs dark:border-gray-800"><span className="shrink-0 text-gray-500">{k}</span><span className="break-all text-end font-medium">{v}</span></div> : null)

export default function TxDetails({ t, accounts = {}, onClose }) {
  const money = useMoney()
  const [copied, setCopied] = useState(false)
  const [mode, setMode] = useState(null) // 'edit' | 'delete' | 'purge'
  const [busy, setBusy] = useState(false)
  const inc = t.type === 'income'
  const tr = t.type === 'transfer'
  const trashed = t.status === 'deleted'
  const run = async (fn, ok) => { setBusy(true); try { await fn(); invalidate('tx', 'acc', 'dash', 'plan'); notify.success(ok); onClose() } catch (e) { notify.error(errMsg(e)); setBusy(false); setMode(null) } }
  const copy = async () => { try { await navigator.clipboard.writeText(t._id); setCopied(true); setTimeout(() => setCopied(false), 1500) } catch { notify.error('কপি করা যায়নি') } }
  const share = async () => {
    const text = `${inc ? 'আয়' : tr ? 'ট্রান্সফার' : 'ব্যয়'}: ${money(t.amount)} — ${t.description || t.categoryName} (${fmtDate(t.date)})`
    try { if (navigator.share) await navigator.share({ title: 'হিসাব খাতা', text }); else { await navigator.clipboard.writeText(text); notify.success('তথ্য কপি হয়েছে') } } catch { /* cancelled */ }
  }
  if (mode === 'edit') return <TxForm type={t.type} initial={t} onClose={onClose} />
  return (
    <>
      <Modal title="লেনদেনের বিবরণ" onClose={busy ? undefined : onClose}>
        <div className="mb-3 rounded-2xl bg-gray-50 py-3 text-center dark:bg-gray-800/60">
          <span className={`mb-1 inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${tr ? 'bg-sky-100 text-sky-700' : inc ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>{tr ? 'ট্রান্সফার' : inc ? 'আয়' : 'ব্যয়'}{trashed ? ' • ট্র্যাশে' : ''}</span>
          <h3 className={`text-2xl font-bold ${tr ? 'text-sky-600' : inc ? 'text-brand-600' : 'text-rose-600'}`}>{tr ? '' : inc ? '+' : '-'}{money(t.amount)}</h3>
          <p className="mt-1 text-sm">{t.description}</p>
        </div>
        <div className="mb-2 flex items-center justify-between text-xs"><span className="text-gray-500">Transaction ID</span>
          <button type="button" onClick={copy} className="flex items-center gap-1.5 rounded-lg bg-gray-100 px-2 py-1 font-mono dark:bg-gray-800">{t._id}{copied ? <Check className="h-3.5 w-3.5 text-brand-600" /> : <Copy className="h-3.5 w-3.5" />}</button></div>
        <Row k="অ্যাকাউন্ট" v={tr ? `${accounts[t.accountId] || ''} → ${accounts[t.toAccountId] || ''}` : accounts[t.accountId]} />
        <Row k="ক্যাটাগরি" v={t.categoryName} />
        <Row k="তারিখ ও সময়" v={`${fmtDate(t.date)} ${fmtTime(t.time)}`} />
        <Row k="পেমেন্ট মাধ্যম" v={!tr && t.paymentMethod} />
        <Row k="রেফারেন্স" v={t.reference} />
        <Row k="নোট" v={t.note} />
        <Row k="তৈরি" v={fmtDateTime(t.createdAt)} />
        <Row k="সর্বশেষ আপডেট" v={fmtDateTime(t.updatedAt)} />
        {safeExternalUrl(t.receiptUrl) && <a href={safeExternalUrl(t.receiptUrl)} target="_blank" rel="noopener noreferrer"><img src={safeExternalUrl(t.receiptUrl)} alt="রসিদ" loading="lazy" className="mt-3 max-h-56 w-full rounded-xl border border-gray-200 object-cover dark:border-gray-700" /></a>}
        {t.history?.length > 0 && <div className="mt-3"><p className="mb-1 text-xs font-bold text-gray-500">সম্পাদনার ইতিহাস</p>{t.history.map((h, i) => <p key={i} className="mb-1 rounded-lg bg-amber-50 p-2 text-[11px] dark:bg-amber-950/30">আগের পরিমাণ: {money(h.before?.amount)} • {h.before?.categoryName} • {fmtDateTime(h.at)}</p>)}</div>}
        <div className="mt-4 grid grid-cols-2 gap-2">
          {trashed ? (<>
            <button type="button" className="btn btn-primary" disabled={busy} onClick={() => run(() => api.post(`/transactions/${t._id}/restore`), 'লেনদেন পুনরুদ্ধার হয়েছে')}><RotateCcw className="h-4 w-4" />Restore</button>
            <button type="button" className="btn btn-danger" onClick={() => setMode('purge')}><Trash2 className="h-4 w-4" />স্থায়ীভাবে মুছুন</button></>) : (<>
            {!tr && <button type="button" className="btn btn-ghost" onClick={() => setMode('edit')}><Edit3 className="h-4 w-4" />সম্পাদনা</button>}
            <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => run(() => api.post(`/transactions/${t._id}/duplicate`), 'লেনদেন ডুপ্লিকেট হয়েছে')}><CopyPlus className="h-4 w-4" />ডুপ্লিকেট</button>
            <button type="button" className="btn btn-ghost" onClick={share}><Share2 className="h-4 w-4" />শেয়ার</button>
            <button type="button" className="btn btn-danger" onClick={() => setMode('delete')}><Trash2 className="h-4 w-4" />মুছুন</button></>)}
        </div>
      </Modal>
      {mode === 'delete' && <ConfirmModal title="লেনদেন মুছবেন?" message="লেনদেনটি ট্র্যাশে যাবে এবং ব্যালেন্স থেকে বাদ পড়বে। পরে Restore করা যাবে।" danger confirmText="ট্র্যাশে পাঠান" busy={busy} onClose={() => setMode(null)} onConfirm={() => run(() => api.del(`/transactions/${t._id}`), 'ট্র্যাশে পাঠানো হয়েছে')} />}
      {mode === 'purge' && <ConfirmModal title="স্থায়ীভাবে মুছবেন?" message="এটি আর ফিরিয়ে আনা যাবে না।" danger confirmText="স্থায়ীভাবে মুছুন" busy={busy} onClose={() => setMode(null)} onConfirm={() => run(() => api.del(`/transactions/${t._id}`, undefined, { permanent: 'true' }), 'স্থায়ীভাবে মুছে ফেলা হয়েছে')} />}
    </>
  )
}
