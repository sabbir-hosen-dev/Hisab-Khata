import { useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ChevronLeft, Download, Edit3, FileSpreadsheet, Plus, Printer, Search, Trash2, Archive, RotateCcw } from 'lucide-react'
import Modal, { ConfirmModal } from '../../components/ui/Modal'
import { ErrorBox, Field, Chips, Segmented } from '../../components/ui/Form'
import CustomSelect from '../../components/ui/CustomSelect'
import ImagePicker from '../../components/ui/ImagePicker'
import { Badge, Empty, ErrorState, Section, Skeleton } from '../../components/ui/Feedback'
import { SimpleBars } from '../../components/charts/Charts'
import { notify } from '../../components/ui/toastApi'
import { api, errMsg } from '../../services/api'
import { invalidate, useQuery } from '../../lib/query'
import { useApp } from '../../contexts/AppContext'
import { useMoney } from '../../hooks/useMoney'
import { useDebounce } from '../../hooks/useDebounce'
import { PERIODS, fmtDate, fmtTime, isValidDateStr, nowTimeStr, periodRange, todayStr } from '../../utils/dates'
import { exportCSV, exportExcel, printPage } from '../../utils/export'
import { newKey } from '../../utils/format'
import { parseAmount } from '../../utils/validators'
import { safeExternalUrl } from '../../utils/url'
import { LedgerForm } from './KitabPage'

const TL = { given: 'আমি দিয়েছি', received: 'আমি পেয়েছি / ফেরত পেয়েছি' }
function TxForm({ ledger, type, initial, onClose }) {
  const { settings } = useApp()
  const key = useRef(newKey('kt'))
  const [f, setF] = useState({ amount: initial?.amount ?? '', purpose: initial?.purpose || '', transactionDate: initial?.transactionDate || todayStr(), transactionTime: initial?.transactionTime || nowTimeStr(), notes: initial?.notes ?? settings.kitab.defaultNote, attachmentUrl: initial?.attachmentUrl || '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const submit = async (e) => {
    e.preventDefault()
    const amt = parseAmount(f.amount)
    if (!amt.ok) return setError('সঠিক টাকার পরিমাণ দিন (০-এর বেশি)।')
    if (!f.purpose.trim()) return setError('কারণ লিখুন।')
    if (!isValidDateStr(f.transactionDate)) return setError('সঠিক তারিখ দিন।')
    setBusy(true); setError('')
    const body = { amount: amt.value, purpose: f.purpose.trim(), transactionDate: f.transactionDate, transactionTime: f.transactionTime, notes: f.notes, attachmentUrl: f.attachmentUrl }
    try {
      if (initial) await api.patch(`/kitab/transactions/${initial._id}`, body); else await api.post(`/kitab/ledgers/${ledger._id}/transactions`, { ...body, type, clientId: key.current })
      invalidate('kitab'); notify.success('লেনদেন সংরক্ষিত হয়েছে'); onClose()
    } catch (err) { if (err.code === 'DUPLICATE') { invalidate('kitab'); onClose(); return } setError(errMsg(err)); setBusy(false) }
  }
  return (
    <Modal title={`${TL[type]} — ${ledger.name}`} onClose={busy ? undefined : onClose}>
      <form onSubmit={submit} noValidate><ErrorBox>{error}</ErrorBox>
        <Field label="টাকার পরিমাণ *"><input className="input text-lg font-bold" inputMode="decimal" autoFocus value={f.amount} onChange={set('amount')} /></Field>
        <Field label="কারণ / বিবরণ *"><input className="input" value={f.purpose} onChange={set('purpose')} placeholder="যেমন: ধার, বাজার, পরিশোধ" /></Field>
        <div className="grid grid-cols-2 gap-3"><Field label="তারিখ"><input type="date" className="input" value={f.transactionDate} onChange={set('transactionDate')} /></Field><Field label="সময়"><input type="time" className="input" value={f.transactionTime} onChange={set('transactionTime')} /></Field></div>
        <Field label="নোট"><input className="input" value={f.notes} onChange={set('notes')} /></Field>
        <ImagePicker value={f.attachmentUrl} onChange={(u) => setF({ ...f, attachmentUrl: u })} label="ছবি / প্রমাণ (ঐচ্ছিক)" />
        <button type="submit" disabled={busy} className={`btn w-full ${type === 'given' ? 'btn-danger' : 'btn-primary'}`}>{busy ? 'সংরক্ষণ হচ্ছে…' : 'সংরক্ষণ করুন'}</button>
      </form>
    </Modal>
  )
}

function Report({ ledger }) {
  const money = useMoney()
  const [group, setGroup] = useState('month')
  const [period, setPeriod] = useState('all')
  const [custom, setCustom] = useState({ from: '', to: '' })
  const r = periodRange(period, custom)
  const q = { from: r.from || undefined, to: r.to || undefined, group }
  const res = useQuery(['kitab', 'report', ledger._id, q], () => api.get(`/kitab/ledgers/${ledger._id}/report`, q))
  const rows = (res.data?.series || []).map((s) => [s.key, s.given, s.received, s.net, s.count])
  const head = ['সময়', 'দিয়েছি', 'পেয়েছি', 'নিট (পাবো +)', 'লেনদেন']
  return (
    <div className="space-y-3">
      <Segmented value={group} onChange={setGroup} options={[['day', 'দৈনিক'], ['month', 'মাসিক'], ['year', 'বার্ষিক']]} />
      <CustomSelect value={period} options={PERIODS.map(([v, l]) => ({ value: v, label: l }))} onChange={setPeriod} title="সময়কাল" />
      {period === 'custom' && <div className="grid grid-cols-2 gap-2"><input type="date" className="input" value={custom.from} onChange={(e) => setCustom({ ...custom, from: e.target.value })} /><input type="date" className="input" value={custom.to} onChange={(e) => setCustom({ ...custom, to: e.target.value })} /></div>}
      <div className="no-print flex gap-2">
        <button type="button" className="btn btn-primary !px-3" disabled={!rows.length} onClick={() => exportCSV(`kitab_${ledger.name}`, head, rows)}><Download className="h-4 w-4" />CSV</button>
        <button type="button" className="btn btn-ghost !px-3" disabled={!rows.length} onClick={() => exportExcel(`kitab_${ledger.name}`, head, rows)}><FileSpreadsheet className="h-4 w-4" />Excel</button>
        <button type="button" className="btn btn-ghost !px-3" onClick={printPage}><Printer className="h-4 w-4" />PDF/প্রিন্ট</button>
      </div>
      {res.error && !res.data ? <ErrorState error={res.error} onRetry={res.refetch} /> : res.loading ? <Skeleton rows={2} /> : !rows.length ? <Empty text="এই সময়ে কোনো লেনদেন নেই।" /> : (
        <>
          <div className="card p-3 text-xs"><b>{ledger.name}</b> — মোট দিয়েছি {money(res.data.totals.given)} • পেয়েছি {money(res.data.totals.received)} • {res.data.totals.net >= 0 ? 'আমি পাবো' : 'আমি দেবো'} {money(Math.abs(res.data.totals.net))}</div>
          <div className="card p-3"><SimpleBars data={res.data.series.map((s) => ({ name: s.key, দিয়েছি: s.given, পেয়েছি: s.received }))} keys={[{ key: 'দিয়েছি', label: 'দিয়েছি', color: '#f43f5e' }, { key: 'পেয়েছি', label: 'পেয়েছি', color: '#10b981' }]} /></div>
          <div className="card overflow-x-auto"><table className="w-full min-w-[420px] text-start text-xs"><thead className="bg-gray-50 dark:bg-gray-800"><tr>{head.map((h) => <th key={h} className="p-2.5 text-start">{h}</th>)}</tr></thead><tbody className="divide-y divide-gray-100 dark:divide-gray-800">{rows.map((r2, i) => <tr key={i}><td className="p-2.5">{r2[0]}</td><td className="p-2.5">{money(r2[1])}</td><td className="p-2.5">{money(r2[2])}</td><td className="p-2.5 font-semibold">{money(r2[3])}</td><td className="p-2.5">{r2[4]}</td></tr>)}</tbody></table></div>
        </>
      )}
    </div>
  )
}

export default function KitabLedgerPage() {
  const { id } = useParams()
  const nav = useNavigate()
  const money = useMoney()
  const { settings } = useApp()
  const [tab, setTab] = useState('tx')
  const [type, setType] = useState('')
  const [q, setQ] = useState('')
  const [period, setPeriod] = useState(settings.kitab.range)
  const [custom, setCustom] = useState({ from: '', to: '' })
  const [sort, setSort] = useState('new')
  const [limit, setLimit] = useState(25)
  const [form, setForm] = useState(null)
  const [edit, setEdit] = useState(false)
  const [del, setDel] = useState(null)
  const [delLedger, setDelLedger] = useState(false)
  const [busy, setBusy] = useState(false)
  const search = useDebounce(q.trim(), 300)
  const l = useQuery(['kitab', 'ledger', id], () => api.get(`/kitab/ledgers/${id}`))
  const r = periodRange(period, custom)
  const params = useMemo(() => ({ from: r.from || undefined, to: r.to || undefined, type: type || undefined, q: search || undefined, sort, limit }), [r.from, r.to, type, search, sort, limit])
  const txs = useQuery(['kitab', 'tx', id, params], () => api.get(`/kitab/ledgers/${id}/transactions`, params), { enabled: !!l.data })
  const ledger = l.data?.item
  if (l.error && !ledger) return <ErrorState error={l.error} onRetry={l.refetch} />
  if (!ledger) return <Skeleton rows={3} h="h-24" />
  const act = async (fn, ok, after) => { setBusy(true); try { await fn(); invalidate('kitab'); notify.success(ok); after?.() } catch (e) { notify.error(errMsg(e)) } finally { setBusy(false) } }
  const items = txs.data?.items || []
  return (
    <div className="space-y-4">
      <Link to="/kitab" className="no-print inline-flex items-center text-xs text-gray-500"><ChevronLeft className="h-4 w-4 rtl:rotate-180" />সব হিসাব</Link>
      <div className="card p-4">
        <div className="flex items-start justify-between gap-2"><div className="min-w-0"><h2 className="truncate text-lg font-bold">{ledger.name} {ledger.isArchived && <Badge>আর্কাইভ</Badge>}</h2><p className="text-xs text-gray-500">{ledger.category}{ledger.phone ? ` • ${ledger.phone}` : ''}{ledger.address ? ` • ${ledger.address}` : ''}</p>{ledger.notes && <p className="text-[11px] text-gray-400">{ledger.notes}</p>}</div>
          <div className="no-print flex shrink-0 gap-1.5"><button type="button" className="btn btn-ghost !p-2" aria-label="সম্পাদনা" onClick={() => setEdit(true)}><Edit3 className="h-4 w-4" /></button>
            <button type="button" className="btn btn-ghost !p-2" aria-label={ledger.isArchived ? 'পুনরুদ্ধার' : 'আর্কাইভ'} disabled={busy} onClick={() => act(() => api.post(`/kitab/ledgers/${id}/${ledger.isArchived ? 'restore' : 'archive'}`), ledger.isArchived ? 'হিসাব পুনরুদ্ধার হয়েছে' : 'হিসাব আর্কাইভ হয়েছে')}>{ledger.isArchived ? <RotateCcw className="h-4 w-4" /> : <Archive className="h-4 w-4" />}</button>
            <button type="button" className="btn btn-ghost !p-2 text-rose-600" aria-label="মুছুন" onClick={() => setDelLedger(true)}><Trash2 className="h-4 w-4" /></button></div></div>
        <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
          <div className="rounded-xl bg-rose-50 p-2.5 dark:bg-rose-900/20"><p className="text-gray-500">মোট দিয়েছি</p><p className="font-bold">{money(ledger.given)}</p></div>
          <div className="rounded-xl bg-emerald-50 p-2.5 dark:bg-emerald-900/20"><p className="text-gray-500">মোট পেয়েছি</p><p className="font-bold">{money(ledger.received)}</p></div>
          <div className="rounded-xl bg-gray-50 p-2.5 dark:bg-gray-800/60"><p className="text-gray-500">{ledger.net > 0 ? 'আমি পাবো' : ledger.net < 0 ? 'আমি দেবো' : 'বাকি'}</p><p className={`font-bold ${ledger.net > 0 ? 'text-brand-600' : ledger.net < 0 ? 'text-rose-600' : ''}`}>{money(Math.abs(ledger.net))}</p></div>
        </div>
      </div>
      {!ledger.isArchived && <div className="no-print grid grid-cols-2 gap-2"><button type="button" className="btn btn-danger" onClick={() => setForm({ type: 'given' })}><Plus className="h-4 w-4" />আমি দিয়েছি</button><button type="button" className="btn btn-primary" onClick={() => setForm({ type: 'received' })}><Plus className="h-4 w-4" />আমি পেয়েছি</button></div>}
      <Chips options={[['tx', 'লেনদেন'], ['report', 'রিপোর্ট']]} value={tab} onChange={setTab} />
      {tab === 'report' ? <Report ledger={ledger} /> : (
        <Section title="লেনদেনের ইতিহাস">
          <div className="space-y-2">
            <Chips options={[['', 'সব'], ['given', 'দিয়েছি'], ['received', 'পেয়েছি']]} value={type} onChange={(v) => { setType(v); setLimit(25) }} />
            <div className="relative"><Search className="absolute start-3.5 top-3 h-4 w-4 text-gray-400" /><input className="input ps-10" value={q} onChange={(e) => { setQ(e.target.value); setLimit(25) }} placeholder="কারণ বা পরিমাণ দিয়ে খুঁজুন" /></div>
            <div className="grid grid-cols-2 gap-2">
              <CustomSelect value={period} options={PERIODS.map(([v, x]) => ({ value: v, label: x }))} onChange={(v) => { setPeriod(v); setLimit(25) }} title="সময়কাল" />
              <CustomSelect value={sort} options={[['new', 'নতুন আগে'], ['old', 'পুরোনো আগে'], ['high', 'বেশি টাকা'], ['low', 'কম টাকা']].map(([v, x]) => ({ value: v, label: x }))} onChange={setSort} title="সাজান" />
            </div>
            {period === 'custom' && <div className="grid grid-cols-2 gap-2"><input type="date" className="input" value={custom.from} onChange={(e) => setCustom({ ...custom, from: e.target.value })} /><input type="date" className="input" value={custom.to} onChange={(e) => setCustom({ ...custom, to: e.target.value })} /></div>}
          </div>
          <div className="mt-3 space-y-2">
            {txs.error && !txs.data ? <ErrorState error={txs.error} onRetry={txs.refetch} /> : txs.loading ? <Skeleton rows={3} /> : items.length === 0 ? <Empty text="কোনো লেনদেন পাওয়া যায়নি।" /> : (
              <div className="card divide-y divide-gray-100 overflow-hidden dark:divide-gray-800">
                {items.map((t) => (
                  <div key={t._id} className="flex items-center gap-3 px-3.5 py-3">
                    <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{t.purpose}</p><p className="text-[11px] text-gray-500">{TL[t.type]} • {fmtDate(t.transactionDate)} {fmtTime(t.transactionTime)}{t.notes ? ` • ${t.notes}` : ''}</p>{safeExternalUrl(t.attachmentUrl) && <a href={safeExternalUrl(t.attachmentUrl)} target="_blank" rel="noopener noreferrer" className="text-[11px] text-brand-600">ছবি দেখুন</a>}</div>
                    <b className={t.type === 'given' ? 'text-rose-600' : 'text-brand-600'}>{money(t.amount)}</b>
                    <div className="no-print flex gap-2"><button type="button" aria-label="সম্পাদনা" className="text-gray-400 hover:text-gray-700" onClick={() => setForm({ type: t.type, initial: t })}><Edit3 className="h-4 w-4" /></button><button type="button" aria-label="মুছুন" className="text-gray-400 hover:text-rose-600" onClick={() => setDel(t)}><Trash2 className="h-4 w-4" /></button></div>
                  </div>
                ))}
              </div>
            )}
            {txs.data && txs.data.total > items.length && <button type="button" className="btn btn-ghost w-full" disabled={txs.fetching} onClick={() => setLimit((x) => x + 25)}>আরও দেখুন ({txs.data.total - items.length})</button>}
          </div>
        </Section>
      )}
      {form && <TxForm ledger={ledger} type={form.type} initial={form.initial} onClose={() => setForm(null)} />}
      {edit && <LedgerForm initial={ledger} onClose={() => setEdit(false)} />}
      {del && <ConfirmModal title="লেনদেন মুছবেন?" message={`${del.purpose} — ${money(del.amount)}। এটি ফেরত আনা যাবে না।`} danger confirmText="মুছুন" busy={busy} onClose={() => setDel(null)} onConfirm={() => act(() => api.del(`/kitab/transactions/${del._id}`), 'লেনদেন মুছে ফেলা হয়েছে', () => setDel(null))} />}
      {delLedger && <ConfirmModal title="পুরো হিসাব মুছবেন?" message={`"${ledger.name}" ও এর সব লেনদেন স্থায়ীভাবে মুছে যাবে। অন্য কোনো হিসাবে প্রভাব পড়বে না।`} danger confirmText="সব মুছুন" busy={busy} onClose={() => setDelLedger(false)} onConfirm={() => act(() => api.del(`/kitab/ledgers/${id}`), 'হিসাব মুছে ফেলা হয়েছে', () => nav('/kitab', { replace: true }))} />}
    </div>
  )
}
