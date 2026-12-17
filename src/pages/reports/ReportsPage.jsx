import { useMemo, useState } from 'react'
import { Download, FileSpreadsheet, Printer } from 'lucide-react'
import { Chips } from '../../components/ui/Form'
import CustomSelect from '../../components/ui/CustomSelect'
import { Empty, ErrorState, PageHeader, Skeleton } from '../../components/ui/Feedback'
import { PERIODS, fmtDate, periodLabel, periodRange } from '../../utils/dates'
import { exportCSV, exportExcel, printPage } from '../../utils/export'
import { percent } from '../../utils/format'
import { useQuery } from '../../lib/query'
import { api } from '../../services/api'
import { useApp } from '../../contexts/AppContext'
import { useMoney } from '../../hooks/useMoney'

const TYPES = [['all', 'সব লেনদেন'], ['income', 'আয়'], ['expense', 'ব্যয়'], ['category', 'ক্যাটাগরি'], ['debt', 'ধার-দেনা'], ['savings', 'সঞ্চয়'], ['kitab', 'হিসাব কিতাব'], ['group', 'গ্রুপ লেনদেন']]
const DEBT = { unpaid: 'বাকি', partial: 'আংশিক পরিশোধ', settled: 'পরিশোধিত' }
const GT = { deposit: 'জমা', withdrawal: 'উত্তোলন', expense: 'খরচ', refund: 'রিফান্ড', settlement: 'Settlement', adjustment: 'Adjustment' }

export default function ReportsPage() {
  const money = useMoney()
  const { profile } = useApp()
  const [type, setType] = useState('all')
  const [period, setPeriod] = useState('month')
  const [custom, setCustom] = useState({ from: '', to: '' })
  const [gid, setGid] = useState('')
  const r = periodRange(period, custom)
  const scope = ['kitab'].includes(type) ? 'kitab' : type === 'group' ? 'groups' : 'personal'
  const q = { scope, from: r.from || undefined, to: r.to || undefined }
  const res = useQuery(['report', q], () => api.get('/data/export', q), { enabled: true })
  const d = res.data?.data

  const table = useMemo(() => {
    if (!d) return null
    const accName = Object.fromEntries((d.personal?.accounts || []).map((a) => [a._id, a.name]))
    const tx = [...(d.personal?.transactions || []).filter((t) => t.status === 'active' && t.type !== 'transfer')].sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`))
    const txRows = (l, iso = false) => l.map((t) => [iso ? String(t.date || '').slice(0, 10) : fmtDate(t.date), t.type === 'income' ? 'আয়' : 'ব্যয়', t.categoryName, t.description, t.amount, accName[t.accountId] || '', t.paymentMethod, t._id])
    const head = ['তারিখ', 'ধরন', 'ক্যাটাগরি', 'বিবরণ', 'পরিমাণ', 'অ্যাকাউন্ট', 'মাধ্যম', 'Transaction ID']
    if (['all', 'income', 'expense'].includes(type)) { const l = tx.filter((t) => type === 'all' || t.type === type); const inc = l.filter((t) => t.type === 'income').reduce((a, t) => a + t.amount, 0); const exp = l.filter((t) => t.type === 'expense').reduce((a, t) => a + t.amount, 0); return { title: TYPES.find(([k]) => k === type)[1], headers: head, rows: txRows(l, false), exportRows: txRows(l, true), money: [4], summary: [['আয়', inc], ['ব্যয়', exp], ['নিট', inc - exp]] } }
    if (type === 'category') { const m = {}; tx.filter((t) => t.type === 'expense').forEach((t) => { const k = t.categoryName; (m[k] ||= { n: 0, v: 0 }); m[k].n += 1; m[k].v += t.amount }); const tot = Object.values(m).reduce((a, x) => a + x.v, 0); return { title: 'ক্যাটাগরি অনুযায়ী ব্যয়', headers: ['ক্যাটাগরি', 'লেনদেন', 'মোট', 'শতাংশ'], rows: Object.entries(m).sort((a, b) => b[1].v - a[1].v).map(([k, x]) => [k, x.n, x.v, `${percent(x.v, tot)}%`]), money: [2], summary: [['মোট ব্যয়', tot]] } }
    if (type === 'debt') { const pays = {}; (d.personal?.debtPayments || []).forEach((p) => { pays[p.debtId] = (pays[p.debtId] || 0) + p.amount }); const l = (d.personal?.debts || []).map((x) => ({ ...x, paid: pays[x._id] || 0 })); const debtRow = (x, iso) => { const rem = Math.max(0, x.totalAmount - x.paid); return [x.personName, x.type === 'receivable' ? 'পাবো' : 'দেবো', x.totalAmount, x.paid, rem, DEBT[rem <= 0 ? 'settled' : x.paid > 0 ? 'partial' : 'unpaid'], iso ? String(x.issueDate || '').slice(0, 10) : fmtDate(x.issueDate)] }; return { title: 'ধার-দেনা', headers: ['ব্যক্তি', 'ধরন', 'মোট', 'পরিশোধিত', 'বাকি', 'অবস্থা', 'তারিখ'], rows: l.map((x) => debtRow(x, false)), exportRows: l.map((x) => debtRow(x, true)), money: [2, 3, 4], summary: [] } }
    if (type === 'savings') { const l = (d.personal?.goals || []).filter((x) => x.status !== 'archived'); return { title: 'সঞ্চয় লক্ষ্য', headers: ['লক্ষ্য', 'লক্ষ্য পরিমাণ', 'জমা', 'অগ্রগতি'], rows: l.map((x) => { const s = (x.entries || []).reduce((a, e) => a + e.amount, 0); return [x.name, x.targetAmount, s, `${percent(s, x.targetAmount)}%`] }), money: [1, 2], summary: [] } }
    if (type === 'kitab') { const names = Object.fromEntries((d.kitab?.kitabLedgers || []).map((l) => [l._id, l.name])); const l = [...(d.kitab?.kitabTransactions || [])].sort((a, b) => String(a.transactionDate || '').localeCompare(String(b.transactionDate || ''))); const kRow = (t, iso) => [iso ? String(t.transactionDate || '').slice(0, 10) : fmtDate(t.transactionDate), names[t.ledgerId] || '', t.type === 'given' ? 'দিয়েছি' : 'পেয়েছি', t.purpose, t.amount, t._id]; return { title: 'হিসাব কিতাব (প্রতিটি খাতা আলাদা)', headers: ['তারিখ', 'খাতা', 'ধরন', 'কারণ', 'পরিমাণ', 'ID'], rows: l.map((t) => kRow(t, false)), exportRows: l.map((t) => kRow(t, true)), money: [4], summary: [] } }
    if (type === 'group') { const gs = d.groups || []; const g = gs.find((x) => x.group._id === gid) || gs[0]; if (!g) return { title: 'গ্রুপ', headers: [], rows: [], money: [], summary: [] }; const nm = Object.fromEntries(g.members.map((m) => [m.userId, m.name])); const gt = [...(g.transactions || [])].sort((a, b) => String(a.transactionDate || '').localeCompare(String(b.transactionDate || ''))); const gRow = (t, iso) => [iso ? String(t.transactionDate || '').slice(0, 10) : fmtDate(t.transactionDate), GT[t.type] || t.type, t.title || t.description, t.amount, nm[t.memberId || t.paidBy || t.payerId || t.createdBy] || '', t.status === 'voided' ? 'বাতিল' : 'সক্রিয়', t._id]; return { title: `${g.group.name} — লেনদেন`, headers: ['তারিখ', 'ধরন', 'বিবরণ', 'পরিমাণ', 'সদস্য', 'অবস্থা', 'ID'], rows: gt.map((t) => gRow(t, false)), exportRows: gt.map((t) => gRow(t, true)), money: [3], summary: [] } }
    return null
  }, [d, type, gid])
  const groups = d?.groups || []
  const base = `HisabKhata_${type}_${r.from || 'all'}_${r.to || 'all'}`
  return (
    <div className="space-y-4">
      <PageHeader title="রিপোর্ট" desc="তৈরি করুন, এক্সপোর্ট করুন বা প্রিন্ট/PDF করুন" />
      <div className="no-print space-y-2">
        <Chips options={TYPES} value={type} onChange={setType} />
        {type === 'group' && groups.length > 0 && <CustomSelect value={gid || groups[0].group._id} options={groups.map((g) => ({ value: g.group._id, label: g.group.name }))} onChange={setGid} title="গ্রুপ" />}
        {!['savings', 'debt'].includes(type) && (<><CustomSelect value={period} options={PERIODS.map(([v, l]) => ({ value: v, label: l }))} onChange={setPeriod} title="সময়কাল" />{period === 'custom' && <div className="grid grid-cols-2 gap-2"><input type="date" className="input" value={custom.from} onChange={(e) => setCustom({ ...custom, from: e.target.value })} /><input type="date" className="input" value={custom.to} onChange={(e) => setCustom({ ...custom, to: e.target.value })} /></div>}</>)}
        <div className="flex gap-2"><button type="button" className="btn btn-primary !px-3" disabled={!table?.rows.length} onClick={() => exportCSV(base, table.headers, table.exportRows || table.rows)}><Download className="h-4 w-4" />CSV</button><button type="button" className="btn btn-ghost !px-3" disabled={!table?.rows.length} onClick={() => exportExcel(base, table.headers, table.exportRows || table.rows)}><FileSpreadsheet className="h-4 w-4" />Excel</button><button type="button" className="btn btn-ghost !px-3" onClick={printPage}><Printer className="h-4 w-4" />PDF/প্রিন্ট</button></div>
      </div>
      {res.error && !res.data ? <ErrorState error={res.error} onRetry={res.refetch} /> : res.loading ? <Skeleton rows={3} /> : (
        <div className="card p-4">
          <div className="mb-3 border-b border-gray-100 pb-3 dark:border-gray-800"><h3 className="text-base font-bold">হিসাব খাতা — {table?.title}</h3><p className="text-xs text-gray-500">{profile?.fullName} • {['savings', 'debt'].includes(type) ? 'সর্বশেষ অবস্থা' : `${periodLabel(period)}${r.from ? `: ${fmtDate(r.from)} – ${fmtDate(r.to)}` : ''}`}</p></div>
          {!table || table.rows.length === 0 ? <Empty text="এই সময়ের কোনো তথ্য নেই।" /> : (
            <>
              {table.summary.length > 0 && <div className="mb-3 flex flex-wrap gap-x-5 gap-y-1 text-xs">{table.summary.map(([l, v]) => <span key={l}>{l}: <b>{money(v)}</b></span>)}</div>}
              <div className="overflow-x-auto"><table className="w-full min-w-[520px] text-xs"><thead className="bg-gray-50 text-gray-500 dark:bg-gray-800"><tr>{table.headers.map((h) => <th key={h} className="whitespace-nowrap p-2.5 text-start">{h}</th>)}</tr></thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">{table.rows.map((row, ri) => <tr key={ri}>{row.map((c, ci) => <td key={ci} className={`p-2.5 ${table.money.includes(ci) ? 'whitespace-nowrap font-semibold' : ''}`}>{table.money.includes(ci) ? money(c) : c}</td>)}</tr>)}</tbody></table></div>
            </>
          )}
        </div>
      )}
    </div>
  )
}
