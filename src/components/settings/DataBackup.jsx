import { useEffect, useRef, useState } from 'react'
import { Download, HardDrive, RefreshCw, Upload } from 'lucide-react'
import { ConfirmModal } from '../ui/Modal'
import CustomSelect from '../ui/CustomSelect'
import { Chips, Row, RowGroup, Toggle } from '../ui/Form'
import { Badge, Empty, ErrorState, Section, Skeleton } from '../ui/Feedback'
import { notify } from '../ui/toastApi'
import { api, errMsg } from '../../services/api'
import { clearQueryCache, invalidate, invalidateAll, useQuery, useSyncStatus } from '../../lib/query'
import { useApp } from '../../contexts/AppContext'
import { useOnline } from '../../hooks/useOnline'
import { PERIODS, fmtDateTime, periodRange, todayStr } from '../../utils/dates'
import { exportCSV, exportExcel, exportJSON } from '../../utils/export'
import { useDebounce } from '../../hooks/useDebounce'
import { Select } from './common'

const COUNT_LABEL = { transactions: 'লেনদেন', accounts: 'অ্যাকাউন্ট', debts: 'ধার-দেনা', budgets: 'বাজেট', goals: 'সঞ্চয় লক্ষ্য', recurring: 'নিয়মিত লেনদেন', kitabLedgers: 'কিতাব খাতা', kitabTransactions: 'কিতাব লেনদেন', categories: 'কাস্টম মান', groups: 'গ্রুপ' }
const bytes = (n) => (n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`)

function Backup() {
  const { settings } = useApp()
  const fileRef = useRef(null)
  const [busy, setBusy] = useState(false)
  const [pending, setPending] = useState(null) // { payload, report }
  const b = settings.backup
  const backup = async () => { setBusy(true); try { const p = await api.get('/data/backup'); exportJSON(`HisabKhata_backup_${todayStr()}`, p); invalidate('storage'); notify.success('ব্যাকআপ ডাউনলোড হয়েছে') } catch (e) { notify.error(errMsg(e)) } finally { setBusy(false) } }
  const pick = async (e) => {
    const file = e.target.files?.[0]; e.target.value = ''
    if (!file) return
    if (file.size > 11 * 1024 * 1024) return notify.error('ফাইল অনেক বড় (সর্বোচ্চ ১০MB)।')
    setBusy(true)
    try {
      const payload = JSON.parse(await file.text())
      if (payload?.meta?.app !== 'hisab-khata' || payload?.meta?.kind !== 'backup') throw new Error('এটি হিসাব খাতার ব্যাকআপ ফাইল নয়।')
      const r = await api.post('/data/restore?dryRun=true', payload)
      setPending({ payload, report: r.report })
    } catch (err) { notify.error(err instanceof SyntaxError ? 'ফাইলটি পড়া যায়নি (অবৈধ JSON)।' : errMsg(err)) } finally { setBusy(false) }
  }
  const restore = async () => { setBusy(true); try { const r = await api.post('/data/restore', pending.payload); invalidateAll(); const n = Object.values(r.report).reduce((s, x) => s + (x.inserted || 0), 0); notify.success(`রিস্টোর সম্পন্ন: ${n}টি নতুন রেকর্ড যুক্ত হয়েছে`); setPending(null) } catch (e) { notify.error(errMsg(e)) } finally { setBusy(false) } }
  return (
    <>
      <RowGroup>
        <Row icon={Download} title="ব্যাকআপ নিন (JSON)" desc={b.lastBackupAt ? `সর্বশেষ: ${fmtDateTime(b.lastBackupAt)} • ${bytes(b.lastBackupBytes)}` : 'এখনো ব্যাকআপ নেওয়া হয়নি'}><button type="button" className="btn btn-primary !px-3 !py-1.5 text-xs" disabled={busy} onClick={backup}>ডাউনলোড</button></Row>
        <Row icon={Upload} title="ব্যাকআপ থেকে রিস্টোর" desc="শুধু নতুন রেকর্ড যুক্ত হবে; বিদ্যমান ডেটা কখনো পরিবর্তন বা মুছে যাবে না"><button type="button" className="btn btn-ghost !px-3 !py-1.5 text-xs" disabled={busy} onClick={() => fileRef.current?.click()}>ফাইল বাছুন</button></Row>
      </RowGroup>
      <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={pick} />
      {pending && (
        <ConfirmModal title="রিস্টোর নিশ্চিত করুন" confirmText="রিস্টোর করুন" busy={busy} onClose={() => setPending(null)} onConfirm={restore} message="ফাইল যাচাই হয়েছে। নিচের রেকর্ডগুলো যুক্ত হবে (যেগুলো আগে থেকেই আছে সেগুলো বাদ যাবে):">
          <div className="max-h-48 space-y-1 overflow-y-auto rounded-xl bg-gray-50 p-3 text-xs dark:bg-gray-800">{Object.entries(pending.report).map(([k, v]) => <p key={k} className="flex justify-between"><span>{COUNT_LABEL[k] || k}</span><span>মোট {v.received ?? v.ignored} • অবৈধ {v.invalid || 0}</span></p>)}</div>
        </ConfirmModal>
      )}
    </>
  )
}

function ExportCenter() {
  const { settings } = useApp()
  const [scope, setScope] = useState('personal')
  const [period, setPeriod] = useState('month')
  const [custom, setCustom] = useState({ from: '', to: '' })
  const [format, setFormat] = useState(settings.kitab.exportFormat)
  const [busy, setBusy] = useState(false)
  const run = async () => {
    const r = periodRange(period, custom)
    setBusy(true)
    try {
      const res = await api.get('/data/export', { scope, from: r.from || undefined, to: r.to || undefined })
      const base = `HisabKhata_${scope}_${todayStr()}`
      if (format === 'json') return exportJSON(base, res)
      let head = []; let rows = []
      if (scope === 'personal') { head = ['তারিখ', 'ধরন', 'ক্যাটাগরি', 'বিবরণ', 'পরিমাণ', 'মাধ্যম', 'ID']; rows = (res.data.personal.transactions || []).filter((t) => t.status === 'active').map((t) => [String(t.date || '').slice(0, 10), t.type, t.categoryName, t.description, t.amount, t.paymentMethod, t._id]) }
      else if (scope === 'kitab') { const nm = Object.fromEntries((res.data.kitab.kitabLedgers || []).map((l) => [l._id, l.name])); head = ['তারিখ', 'খাতা', 'ধরন', 'কারণ', 'পরিমাণ', 'ID']; rows = (res.data.kitab.kitabTransactions || []).map((t) => [String(t.transactionDate || '').slice(0, 10), nm[t.ledgerId], t.type, t.purpose, t.amount, t._id]) }
      else { head = ['গ্রুপ', 'তারিখ', 'ধরন', 'বিবরণ', 'পরিমাণ', 'অবস্থা', 'ID']; rows = (res.data.groups || []).flatMap((g) => g.transactions.map((t) => [g.group.name, String(t.transactionDate || '').slice(0, 10), t.type, t.title || t.description, t.amount, t.status, t._id])) }
      if (!rows.length) return notify.info('এই সময়ে কোনো তথ্য নেই।')
      if (format === 'xls') exportExcel(base, head, rows); else exportCSV(base, head, rows)
    } catch (e) { notify.error(errMsg(e)) } finally { setBusy(false) }
  }
  return (
    <div className="card space-y-2 p-4">
      <p className="text-sm font-bold">এক্সপোর্ট সেন্টার</p>
      <CustomSelect value={scope} onChange={setScope} title="কী এক্সপোর্ট করবেন" options={[{ value: 'personal', label: 'ব্যক্তিগত লেনদেন' }, { value: 'kitab', label: 'হিসাব কিতাব' }, { value: 'groups', label: 'গ্রুপ লেনদেন' }]} />
      <CustomSelect value={period} onChange={setPeriod} title="সময়কাল" options={PERIODS.map(([v, l]) => ({ value: v, label: l }))} />
      {period === 'custom' && <div className="grid grid-cols-2 gap-2"><input type="date" className="input" value={custom.from} onChange={(e) => setCustom({ ...custom, from: e.target.value })} /><input type="date" className="input" value={custom.to} onChange={(e) => setCustom({ ...custom, to: e.target.value })} /></div>}
      <CustomSelect value={format} onChange={setFormat} title="ফরম্যাট" options={[{ value: 'csv', label: 'CSV' }, { value: 'xls', label: 'Excel (.xls)' }, { value: 'json', label: 'JSON' }]} />
      <button type="button" className="btn btn-primary w-full" disabled={busy} onClick={run}>{busy ? 'প্রস্তুত হচ্ছে…' : 'এক্সপোর্ট করুন'}</button>
      <p className="text-[11px] text-gray-500">PDF চাইলে রিপোর্ট পেজ থেকে "PDF/প্রিন্ট" ব্যবহার করুন।</p>
    </div>
  )
}

function Storage() {
  const st = useQuery(['storage'], () => api.get('/me/storage'))
  const [est, setEst] = useState(null)
  const [confirm, setConfirm] = useState(false)
  useEffect(() => { navigator.storage?.estimate?.().then(setEst).catch(() => {}) }, [])
  const clear = async () => { try { clearQueryCache(); if ('caches' in window) await Promise.all((await caches.keys()).map((k) => caches.delete(k))); sessionStorage.clear(); invalidateAll(); notify.success('ডিভাইসের ক্যাশ পরিষ্কার হয়েছে (আপনার ডেটা অক্ষত)') } catch (e) { notify.error(errMsg(e)) } setConfirm(false) }
  return (
    <div className="space-y-3">
      <div className="card p-4"><p className="mb-2 text-sm font-bold">ক্লাউডে সংরক্ষিত রেকর্ড</p>{st.error && !st.data ? <ErrorState error={st.error} onRetry={st.refetch} /> : st.loading ? <Skeleton rows={1} h="h-16" /> : <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">{Object.entries(st.data?.counts || {}).map(([k, v]) => <p key={k} className="flex justify-between"><span className="text-gray-500">{COUNT_LABEL[k] || k}</span><b>{v}</b></p>)}</div>}</div>
      <RowGroup>
        <Row icon={HardDrive} title="ডিভাইসের ক্যাশ" desc={est ? `ব্যবহৃত ~${bytes(est.usage || 0)}` : 'তথ্য পাওয়া যায়নি'}><button type="button" className="btn btn-ghost !px-3 !py-1.5 text-xs" onClick={() => setConfirm(true)}>ক্যাশ পরিষ্কার</button></Row>
      </RowGroup>
      {confirm && <ConfirmModal title="ক্যাশ পরিষ্কার করবেন?" message="শুধু এই ডিভাইসের সাময়িক ফাইল মুছবে। আপনার হিসাব, লেনদেন বা সেটিংস মুছবে না।" confirmText="পরিষ্কার করুন" onClose={() => setConfirm(false)} onConfirm={clear} />}
    </div>
  )
}

function Sync() {
  const { settings, update } = useApp()
  const online = useOnline()
  const s = useSyncStatus()
  return (
    <RowGroup>
      <Row title="অবস্থা">{!online ? <Badge tone="red">অফলাইন</Badge> : s.inflight > 0 ? <Badge tone="amber">সিঙ্ক হচ্ছে…</Badge> : s.lastError ? <Badge tone="red">ত্রুটি</Badge> : <Badge tone="green">সিঙ্ক আপ-টু-ডেট</Badge>}</Row>
      <Row title="সর্বশেষ সিঙ্ক" desc={s.lastError ? `সমস্যা: ${s.lastError}` : undefined}>{s.lastSyncAt ? fmtDateTime(s.lastSyncAt) : '—'}</Row>
      <Row title="অপেক্ষমাণ পরিবর্তন" desc="অফলাইনে কোনো লেনদেন সংরক্ষণ হয় না, তাই কিছুই জমে থাকে না।">০টি</Row>
      <Row icon={RefreshCw} title="এখনই সিঙ্ক করুন"><button type="button" className="btn btn-primary !px-3 !py-1.5 text-xs" disabled={!online} onClick={() => { invalidateAll(); notify.success('সিঙ্ক শুরু হয়েছে') }}>সিঙ্ক</button></Row>
      <Row title="অটো সিঙ্ক"><Toggle checked={settings.sync.auto} onChange={(v) => update({ sync: { auto: v } }, { silent: true })} label="অটো সিঙ্ক" /></Row>
      {settings.sync.auto && <Row title="কত সেকেন্ড পরপর"><Select><CustomSelect value={String(settings.sync.intervalSec)} title="ব্যবধান" onChange={(v) => update({ sync: { intervalSec: Number(v) } }, { silent: true })} options={['30', '60', '120', '300'].map((v) => ({ value: v, label: `${v} সেকেন্ড` }))} /></Select></Row>}
    </RowGroup>
  )
}

function History() {
  const [q, setQ] = useState('')
  const [type, setType] = useState('')
  const [limit, setLimit] = useState(25)
  const search = useDebounce(q.trim(), 300)
  const res = useQuery(['activity', search, type, limit], () => api.get('/me/activity', { q: search || undefined, type: type || undefined, limit }))
  const items = res.data?.items || []
  return (
    <div className="space-y-3">
      <input className="input" placeholder="খুঁজুন…" value={q} onChange={(e) => { setQ(e.target.value); setLimit(25) }} />
      <Chips options={[['', 'সব'], ['login', 'লগইন'], ['settings', 'সেটিংস'], ['profile', 'প্রোফাইল'], ['backup', 'ব্যাকআপ'], ['export', 'এক্সপোর্ট'], ['security', 'নিরাপত্তা']]} value={type} onChange={(v) => { setType(v); setLimit(25) }} />
      {res.error && !res.data ? <ErrorState error={res.error} onRetry={res.refetch} /> : res.loading ? <Skeleton rows={3} /> : items.length === 0 ? <Empty text="কোনো কার্যকলাপ নেই।" /> : <RowGroup>{items.map((a) => <Row key={a._id} title={a.summary} desc={`${fmtDateTime(a.at)}${a.device ? ` • ${String(a.device).slice(0, 40)}` : ''}`} />)}</RowGroup>}
      {res.data && res.data.total > items.length && <button type="button" className="btn btn-ghost w-full" onClick={() => setLimit((l) => l + 25)}>আরও দেখুন</button>}
    </div>
  )
}

export default function DataBackup() {
  const [tab, setTab] = useState('backup')
  return (
    <div className="space-y-3">
      <Chips options={[['backup', 'ব্যাকআপ'], ['export', 'এক্সপোর্ট'], ['sync', 'সিঙ্ক'], ['storage', 'স্টোরেজ'], ['history', 'কার্যকলাপ']]} value={tab} onChange={setTab} />
      {tab === 'backup' && <Backup />}
      {tab === 'export' && <ExportCenter />}
      {tab === 'sync' && <Sync />}
      {tab === 'storage' && <Storage />}
      {tab === 'history' && <History />}
    </div>
  )
}
