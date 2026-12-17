import { useState } from 'react'
import { Download, FileSpreadsheet, Printer } from 'lucide-react'
import { Segmented } from '../ui/Form'
import CustomSelect from '../ui/CustomSelect'
import { Empty, ErrorState, Skeleton } from '../ui/Feedback'
import { Donut, SimpleBars } from '../charts/Charts'
import { notify } from '../ui/toastApi'
import { api, errMsg } from '../../services/api'
import { useQuery } from '../../lib/query'
import { useMoney } from '../../hooks/useMoney'
import { PERIODS, periodRange } from '../../utils/dates'
import { exportCSV, exportExcel, printPage } from '../../utils/export'
import { TYPE_LABEL } from './GroupTxForm'

export default function GroupReports({ group, nameOf }) {
  const money = useMoney()
  const [grp, setGrp] = useState('month')
  const [period, setPeriod] = useState('all')
  const [custom, setCustom] = useState({ from: '', to: '' })
  const r = periodRange(period, custom)
  const q = { from: r.from || undefined, to: r.to || undefined, group: grp }
  const res = useQuery(['group', 'report', group._id, q], () => api.get(`/groups/${group._id}/report`, q))
  const [exporting, setExporting] = useState(false)
  const d = res.data
  const exportAll = async (kind) => {
    if (exporting) return
    setExporting(true)
    try {
      const rows = []
      for (let page = 1; page <= 20; page += 1) {
        const x = await api.get(`/groups/${group._id}/transactions`, { from: q.from, to: q.to, limit: 100, page, sort: 'old' })
        rows.push(...x.items)
        if (rows.length >= x.total) break
      }
      const head = ['তারিখ', 'ধরন', 'বিবরণ', 'পরিমাণ', 'সদস্য', 'Transaction ID']
      const body = rows.map((t) => [String(t.transactionDate || '').slice(0, 10), TYPE_LABEL[t.type] || t.type, t.title || t.description, t.amount, nameOf(t.memberId || t.paidBy || t.payerId || t.createdBy), t._id])
      if (!body.length) return notify.info('এই সময়ে কোনো লেনদেন নেই।')
      if (kind === 'csv') exportCSV(`group_${group.name}`, head, body); else exportExcel(`group_${group.name}`, head, body)
    } catch (e) { notify.error(errMsg(e)) } finally { setExporting(false) }
  }
  return (
    <div className="space-y-3">
      <Segmented value={grp} onChange={setGrp} options={[['day', 'দৈনিক'], ['month', 'মাসিক'], ['year', 'বার্ষিক']]} />
      <CustomSelect value={period} options={PERIODS.map(([v, l]) => ({ value: v, label: l }))} onChange={setPeriod} title="সময়কাল" />
      {period === 'custom' && <div className="grid grid-cols-2 gap-2"><input type="date" className="input" value={custom.from} onChange={(e) => setCustom({ ...custom, from: e.target.value })} /><input type="date" className="input" value={custom.to} onChange={(e) => setCustom({ ...custom, to: e.target.value })} /></div>}
      <div className="no-print flex gap-2"><button type="button" className="btn btn-primary !px-3" disabled={exporting} onClick={() => exportAll('csv')}><Download className="h-4 w-4" />CSV</button><button type="button" className="btn btn-ghost !px-3" disabled={exporting} onClick={() => exportAll('xls')}><FileSpreadsheet className="h-4 w-4" />Excel</button><button type="button" className="btn btn-ghost !px-3" onClick={printPage}><Printer className="h-4 w-4" />PDF/প্রিন্ট</button></div>
      {res.error && !res.data ? <ErrorState error={res.error} onRetry={res.refetch} /> : res.loading ? <Skeleton rows={3} /> : !d || d.series.length === 0 ? <Empty text="এই সময়ে কোনো তথ্য নেই।" /> : (
        <>
          <div className="card p-3"><p className="mb-2 text-xs font-bold">জমা বনাম খরচ</p><SimpleBars data={d.series.map((s) => ({ name: s.key, জমা: s.deposits, খরচ: s.expenses }))} keys={[{ key: 'জমা', label: 'জমা', color: '#10b981' }, { key: 'খরচ', label: 'খরচ', color: '#f43f5e' }]} /></div>
          <div className="card p-3"><p className="mb-2 text-xs font-bold">ক্যাটাগরি অনুযায়ী খরচ</p><Donut data={d.byCategory} total={d.byCategory.reduce((a, c) => a + c.value, 0)} /></div>
          <div className="card p-3"><p className="mb-2 text-xs font-bold">সদস্যভিত্তিক জমা ও খরচের অংশ</p><SimpleBars data={[...new Set([...Object.keys(d.contributions), ...Object.keys(d.expenseShares)])].map((u) => ({ name: nameOf(u).split(' ')[0], জমা: d.contributions[u] || 0, অংশ: d.expenseShares[u] || 0 }))} keys={[{ key: 'জমা', label: 'জমা' }, { key: 'অংশ', label: 'খরচের অংশ' }]} /></div>
          <div className="card overflow-x-auto"><table className="w-full min-w-[360px] text-xs"><thead className="bg-gray-50 dark:bg-gray-800"><tr>{['সময়', 'জমা', 'খরচ', 'Settlement'].map((h) => <th key={h} className="p-2.5 text-start">{h}</th>)}</tr></thead><tbody className="divide-y divide-gray-100 dark:divide-gray-800">{d.series.map((s) => <tr key={s.key}><td className="p-2.5">{s.key}</td><td className="p-2.5">{money(s.deposits)}</td><td className="p-2.5">{money(s.expenses)}</td><td className="p-2.5">{money(s.settlements)}</td></tr>)}</tbody></table></div>
        </>
      )}
    </div>
  )
}
