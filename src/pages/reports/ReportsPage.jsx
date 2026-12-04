import { useMemo, useState } from 'react'
import { collection, query, where } from 'firebase/firestore'
import { db } from '../../config/firebase'
import { useSnapshot } from '../../hooks/useSnapshot'
import { Download, FileSpreadsheet, Printer } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { useDebts, useGoals, usePersonalTransactions } from '../../hooks/usePersonal'
import { useGroupLedgers, useMyGroups } from '../../hooks/useGroups'
import { useMoney } from '../../hooks/useMoney'
import { PeriodFilter } from '../../components/dashboard/DashboardParts'
import { Chips } from '../../components/ui/Form'
import { Empty, ErrorState, Skeleton } from '../../components/ui/Feedback'
import { activeOnly, filterRange, goalSaved, totalsOf, categoryBreakdown } from '../../utils/finance'
import { fmtDate, inRange, periodRange, PERIODS } from '../../utils/dates'
import { exportCSV, exportExcel, printPage } from '../../utils/export'
import { percent } from '../../utils/format'

const TYPES = [['all', 'সব লেনদেন'], ['income', 'আয়'], ['expense', 'ব্যয়'], ['category', 'ক্যাটাগরি'], ['debt', 'ধার-দেনা'], ['savings', 'সঞ্চয়'], ['groupMembers', 'গ্রুপ: সদস্যভিত্তিক'], ['groupLedger', 'গ্রুপ: লেনদেন']]
const DEBT_STATUS = { unpaid: 'বাকি', partial: 'আংশিক পরিশোধ', settled: 'পরিশোধিত' }
const periodLabel = (k) => PERIODS.find(([x]) => x === k)?.[1] || ''

export default function ReportsPage() {
  const { user, profile } = useAuth()
  const uid = user.uid
  const money = useMoney()
  const tx = usePersonalTransactions(uid)
  const debts = useDebts(uid)
  const goals = useGoals(uid)
  const my = useMyGroups(uid)
  const gl = useGroupLedgers(useMemo(() => my.groups.map((g) => g.id), [my.groups]))
  const [type, setType] = useState('all')
  const [period, setPeriod] = useState('month')
  const [custom, setCustom] = useState({ from: '', to: '' })
  const [gid, setGid] = useState('')
  const range = useMemo(() => periodRange(period, custom), [period, custom])
  const group = my.groups.find((g) => g.id === (gid || my.groups[0]?.id))
  const members = useSnapshot(() => (group ? query(collection(db, 'groupMembers'), where('groupId', '==', group.id)) : null), [group?.id])

  const table = useMemo(() => {
    const all = filterRange(activeOnly(tx.data || []), range)
    const txRows = (list) => list.map((t) => [fmtDate(t.date), t.type === 'income' ? 'আয়' : 'ব্যয়', t.categoryName, t.description, t.amount, t.paymentMethod, t.transactionId || t.id])
    const txHead = ['তারিখ', 'ধরন', 'ক্যাটাগরি', 'বিবরণ', 'পরিমাণ', 'মাধ্যম', 'Transaction ID']
    if (type === 'all' || type === 'income' || type === 'expense') {
      const list = all.filter((t) => type === 'all' || t.type === type)
      const t = totalsOf(list)
      return { title: TYPES.find(([k]) => k === type)[1], headers: txHead, rows: txRows(list), summary: [['মোট আয়', t.income], ['মোট ব্যয়', t.expense], ['নিট', t.net]], moneyCols: [4] }
    }
    if (type === 'category') {
      const cats = categoryBreakdown(all, 'expense')
      const total = cats.reduce((a, c) => a + c.value, 0)
      return { title: 'ক্যাটাগরি অনুযায়ী ব্যয়', headers: ['ক্যাটাগরি', 'লেনদেন সংখ্যা', 'মোট', 'শতাংশ'], rows: cats.map((c) => [c.name, all.filter((t) => t.type === 'expense' && (t.categoryName || 'অন্যান্য') === c.name).length, c.value, `${percent(c.value, total)}%`]), summary: [['মোট ব্যয়', total]], moneyCols: [2] }
    }
    if (type === 'debt') {
      const list = (debts.data || []).filter((d) => inRange(d.issueDate, range))
      return { title: 'ধার-দেনার রিপোর্ট', headers: ['ব্যক্তি', 'ধরন', 'মোট', 'পরিশোধিত', 'বাকি', 'অবস্থা', 'তারিখ', 'শেষ তারিখ'], rows: list.map((d) => [d.personName, d.type === 'receivable' ? 'পাবো' : 'দেবো', d.totalAmount, d.paid, Math.max(0, d.remaining), DEBT_STATUS[d.status], fmtDate(d.issueDate), d.dueDate ? fmtDate(d.dueDate) : '']), summary: [['মোট বাকি পাবো', list.filter((d) => d.type === 'receivable').reduce((a, d) => a + Math.max(0, d.remaining), 0)], ['মোট বাকি দেবো', list.filter((d) => d.type === 'payable').reduce((a, d) => a + Math.max(0, d.remaining), 0)]], moneyCols: [2, 3, 4] }
    }
    if (type === 'savings') {
      const list = (goals.data || []).filter((g) => g.status !== 'archived')
      return { title: 'সঞ্চয় লক্ষ্যের রিপোর্ট', headers: ['লক্ষ্য', 'লক্ষ্য পরিমাণ', 'জমা', 'অগ্রগতি', 'অবস্থা'], rows: list.map((g) => [g.goalName, g.targetAmount, goalSaved(g), `${percent(goalSaved(g), g.targetAmount)}%`, g.status === 'completed' ? 'পূর্ণ' : 'চলমান']), summary: [['মোট সঞ্চয়', list.reduce((a, g) => a + goalSaved(g), 0)]], moneyCols: [1, 2] }
    }
    const l = group && gl.ledgers[group.id]
    if (!l) return { title: 'গ্রুপ রিপোর্ট', headers: [], rows: [], summary: [], moneyCols: [] }
    if (type === 'groupMembers') {
      const rows = Object.entries(l.ledger.members).map(([u, s]) => [u, s.deposited, s.paidPocket, s.share, s.settlePaid, s.settleReceived, s.net])
      return { title: `${group.name} - সদস্যভিত্তিক হিসাব`, headers: ['সদস্য', 'জমা', 'নিজের পকেট', 'খরচের অংশ', 'Settlement দিয়েছে', 'Settlement পেয়েছে', 'নেট'], rows, summary: [['ফান্ড ব্যালেন্স', l.ledger.pool], ['মোট খরচ', l.ledger.totals.expenses]], moneyCols: [1, 2, 3, 4, 5, 6] }
    }
    const list = l.entries.filter((e) => ['deposit', 'expense', 'settlement'].includes(e.type) && inRange(e.date, range)).sort((a, b) => (a.createdMs || 0) - (b.createdMs || 0))
    return { title: `${group.name} - লেনদেন`, headers: ['তারিখ', 'ধরন', 'বিবরণ', 'পরিমাণ', 'Paid By', 'অবস্থা', 'Transaction ID'], rows: list.map((e) => [fmtDate(e.date), { deposit: 'জমা', expense: 'খরচ', settlement: 'Settlement' }[e.type], e.description, (l.ledger.effective[e.id] || e).amount, e.paidBy, l.ledger.reversed.has(e.id) ? 'বাতিল' : 'সক্রিয়', e.id]), summary: [['মোট জমা', l.ledger.totals.deposits], ['মোট খরচ', l.ledger.totals.expenses]], moneyCols: [3] }
  }, [type, range, tx.data, debts.data, goals.data, gl.ledgers, group, my.groups])

  // Member IDs -> names for group reports.
  const nameMap = useMemo(() => Object.fromEntries((members.data || []).map((m) => [m.userId, m.name])), [members.data])
  const display = (row) => row.map((c, i) => (i === 0 && type === 'groupMembers') || (type === 'groupLedger' && i === 4) ? (nameMap[c] || c) : c)
  const exportRows = table.rows.map((r) => display(r))
  const fileBase = `Hisab_Khata_${type}_${range.from}_${range.to}`.replace(/[^\w-]/g, '_')

  if (tx.error) return <ErrorState error={tx.error} onRetry={tx.retry} />
  if (tx.loading) return <Skeleton rows={3} />
  const isGroup = type === 'groupMembers' || type === 'groupLedger'
  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap items-center justify-between gap-2">
        <div><h2 className="text-lg font-bold">রিপোর্ট</h2><p className="text-xs text-gray-500">তৈরি করুন, এক্সপোর্ট করুন বা প্রিন্ট/PDF করুন</p></div>
        <div className="flex gap-2">
          <button type="button" className="btn btn-primary !px-3" onClick={() => exportCSV(fileBase, table.headers, exportRows)} disabled={!table.rows.length}><Download className="h-4 w-4" />CSV</button>
          <button type="button" className="btn btn-ghost !px-3" onClick={() => exportExcel(fileBase, table.headers, exportRows)} disabled={!table.rows.length}><FileSpreadsheet className="h-4 w-4" />Excel</button>
          <button type="button" className="btn btn-ghost !px-3" onClick={printPage}><Printer className="h-4 w-4" />PDF/প্রিন্ট</button>
        </div>
      </div>
      <div className="no-print space-y-2">
        <Chips options={TYPES} value={type} onChange={setType} />
        {isGroup && my.groups.length > 0 && <select className="input" value={group?.id || ''} onChange={(e) => setGid(e.target.value)} aria-label="গ্রুপ">{my.groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</select>}
        {type !== 'savings' && <PeriodFilter period={period} custom={custom} onPeriod={setPeriod} onCustom={setCustom} />}
      </div>
      <div className="card p-4">
        <div className="mb-3 border-b border-gray-100 pb-3 dark:border-gray-800"><h3 className="text-base font-bold">হিসাব খাতা — {table.title}</h3>
          <p className="text-xs text-gray-500">{profile?.fullName} • {type === 'savings' ? 'সর্বশেষ অবস্থা' : `${periodLabel(period)}: ${fmtDate(range.from.startsWith('0000') ? '' : range.from)} ${range.to.startsWith('9999') ? '' : `- ${fmtDate(range.to)}`}`}</p></div>
        {isGroup && !group ? <Empty text="কোনো গ্রুপ নেই।" /> : table.rows.length === 0 ? <Empty text="এই সময়ের কোনো তথ্য নেই।" /> : (
          <>
            <div className="mb-3 flex flex-wrap gap-x-5 gap-y-1 text-xs">{table.summary.map(([l, v]) => <span key={l}>{l}: <b>{money(v)}</b></span>)}</div>
            <div className="overflow-x-auto"><table className="w-full min-w-[520px] text-left text-xs">
              <thead className="bg-gray-50 text-gray-500 dark:bg-gray-800"><tr>{table.headers.map((h) => <th key={h} className="whitespace-nowrap p-2.5">{h}</th>)}</tr></thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">{table.rows.map((r, ri) => <tr key={ri}>{display(r).map((c, ci) => <td key={ci} className={`p-2.5 ${table.moneyCols.includes(ci) ? 'whitespace-nowrap text-right font-semibold' : ''}`}>{table.moneyCols.includes(ci) ? money(c) : c}</td>)}</tr>)}</tbody>
            </table></div>
          </>
        )}
      </div>
    </div>
  )
}
