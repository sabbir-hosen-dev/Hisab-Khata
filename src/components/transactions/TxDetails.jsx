import { useState } from 'react'
import { Check, Copy, Edit3, RotateCcw, Trash2 } from 'lucide-react'
import Modal, { ConfirmModal } from '../ui/Modal'
import { useToast } from '../ui/Toast'
import { useMoney } from '../../hooks/useMoney'
import { errMsg } from '../../services/firebase/guard'
import { fmtDate, fmtDateTime } from '../../utils/dates'

const Row = ({ k, v }) => (v ? <div className="flex justify-between gap-4 border-b border-gray-100 py-2 text-xs dark:border-gray-800"><span className="shrink-0 text-gray-500">{k}</span><span className="break-all text-right font-medium">{v}</span></div> : null)

export default function TxDetails({ t, onClose, onEdit, onTrash, onRestore }) {
  const money = useMoney()
  const toast = useToast()
  const [copied, setCopied] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const [busy, setBusy] = useState(false)
  const inc = t.type === 'income'
  const deleted = t.status === 'deleted'
  const copy = async () => { try { await navigator.clipboard.writeText(t.transactionId || t.id); setCopied(true); setTimeout(() => setCopied(false), 1500) } catch { toast.error('কপি করা যায়নি') } }
  const run = async (fn, okMsg) => { setBusy(true); try { await fn(); toast.success(okMsg); onClose() } catch (e) { toast.error(errMsg(e)); setBusy(false) } }
  return (
    <>
      <Modal title="লেনদেনের বিবরণ" onClose={onClose}>
        <div className="mb-3 rounded-2xl bg-gray-50 py-3 text-center dark:bg-gray-800/60">
          <span className={`mb-1 inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${inc ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>{inc ? 'আয়' : 'ব্যয়'}{deleted ? ' • ট্র্যাশে' : ''}</span>
          <h3 className={`text-2xl font-bold ${inc ? 'text-brand-600' : 'text-rose-600'}`}>{inc ? '+' : '-'}{money(t.amount)}</h3>
          <p className="mt-1 text-sm">{t.description}</p>
        </div>
        <div className="mb-2 flex items-center justify-between text-xs"><span className="text-gray-500">Transaction ID</span>
          <button type="button" onClick={copy} className="flex items-center gap-1.5 rounded-lg bg-gray-100 px-2 py-1 font-mono dark:bg-gray-800">{t.transactionId || t.id}{copied ? <Check className="h-3.5 w-3.5 text-brand-600" /> : <Copy className="h-3.5 w-3.5" />}</button></div>
        <Row k="ক্যাটাগরি" v={t.categoryName} />
        <Row k="তারিখ ও সময়" v={`${fmtDate(t.date)} ${t.time || ''}`} />
        <Row k="পেমেন্ট মাধ্যম" v={t.paymentMethod} />
        <Row k="আয়ের উৎস" v={t.source} />
        <Row k="পেমেন্ট রেফারেন্স" v={t.reference} />
        <Row k="নোট" v={t.note} />
        <Row k="তৈরি" v={fmtDateTime(t.createdAt)} />
        <Row k="সর্বশেষ আপডেট" v={fmtDateTime(t.updatedAt)} />
        {t.receiptUrl && <a href={t.receiptUrl} target="_blank" rel="noreferrer"><img src={t.receiptUrl} alt="রসিদ" loading="lazy" className="mt-3 max-h-56 w-full rounded-xl border border-gray-200 object-cover dark:border-gray-700" /></a>}
        {t.history?.length > 0 && (
          <div className="mt-3"><p className="mb-1 text-xs font-bold text-gray-500">সম্পাদনার ইতিহাস</p>
            {t.history.map((h, i) => <p key={i} className="mb-1 rounded-lg bg-amber-50 p-2 text-[11px] dark:bg-amber-950/30">আগের পরিমাণ: {money(h.amount)} • {h.categoryName} • {h.description}</p>)}</div>
        )}
        <div className="mt-4 grid grid-cols-2 gap-2">
          {deleted ? <button type="button" className="btn btn-primary col-span-2" disabled={busy} onClick={() => run(onRestore, 'লেনদেন পুনরুদ্ধার হয়েছে')}><RotateCcw className="h-4 w-4" />Restore করুন</button> : (<>
            <button type="button" className="btn btn-ghost" onClick={onEdit}><Edit3 className="h-4 w-4" />সম্পাদনা</button>
            <button type="button" className="btn btn-danger" onClick={() => setConfirm(true)}><Trash2 className="h-4 w-4" />ট্র্যাশে পাঠান</button></>)}
        </div>
      </Modal>
      {confirm && <ConfirmModal title="ট্র্যাশে পাঠাবেন?" message="লেনদেনটি ট্র্যাশে যাবে এবং ব্যালেন্স থেকে বাদ পড়বে। পরে Restore করা যাবে।" danger confirmText="ট্র্যাশে পাঠান" busy={busy} onClose={() => setConfirm(false)} onConfirm={() => run(onTrash, 'ট্র্যাশে পাঠানো হয়েছে')} />}
    </>
  )
}
