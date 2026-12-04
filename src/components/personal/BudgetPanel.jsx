import { useMemo, useState } from 'react'
import { AlertTriangle, Trash2 } from 'lucide-react'
import { ErrorBox } from '../ui/Form'
import { ProgressBar, Section } from '../ui/Feedback'
import { useToast } from '../ui/Toast'
import { useMoney } from '../../hooks/useMoney'
import { removeBudget, saveBudget } from '../../services/planning/planningService'
import { errMsg } from '../../services/firebase/guard'
import { monthKey, todayStr } from '../../utils/dates'
import { percent } from '../../utils/format'
import { activeOnly } from '../../utils/finance'

export default function BudgetPanel({ uid, budgets, tx, cats }) {
  const money = useMoney()
  const toast = useToast()
  const month = monthKey(todayStr())
  const [cat, setCat] = useState('all')
  const [limit, setLimit] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const expenses = useMemo(() => activeOnly(tx).filter((t) => t.type === 'expense' && t.date?.startsWith(month)), [tx, month])
  const list = (budgets || []).filter((b) => b.month === month)
  const submit = async (e) => {
    e.preventDefault()
    const c = cats.expense.find((x) => x.id === cat)
    setError(''); setBusy(true)
    try { await saveBudget(uid, { month, category: cat, categoryName: cat === 'all' ? 'মোট মাসিক বাজেট' : c?.name || cat, limitAmount: limit }); setLimit(''); toast.success('বাজেট সংরক্ষিত হয়েছে') } catch (err) { setError(errMsg(err)) } finally { setBusy(false) }
  }
  return (
    <Section title={`মাসিক বাজেট (${month})`}>
      <div className="card space-y-3 p-4">
        <form onSubmit={submit} className="flex flex-wrap gap-2" noValidate>
          <select className="input min-w-[8rem] flex-1" value={cat} onChange={(e) => setCat(e.target.value)}><option value="all">মোট মাসিক বাজেট</option>{cats.expense.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
          <input className="input w-28" inputMode="decimal" placeholder="সীমা" value={limit} onChange={(e) => setLimit(e.target.value)} />
          <button type="submit" disabled={busy} className="btn btn-primary">সেট</button>
        </form>
        <ErrorBox>{error}</ErrorBox>
        {list.length === 0 && <p className="text-center text-xs text-gray-400">এই মাসের কোনো বাজেট সেট করা নেই।</p>}
        {list.map((b) => {
          const spent = expenses.filter((t) => b.category === 'all' || t.category === b.category).reduce((a, t) => a + t.amount, 0)
          const pct = percent(spent, b.limitAmount)
          const over = spent > b.limitAmount
          const warn = !over && pct >= 80
          return (
            <div key={b.id} className="space-y-1 text-xs">
              <div className="flex items-center justify-between font-medium"><span>{b.categoryName}</span>
                <span className="flex items-center gap-2">{money(spent)} / {money(b.limitAmount)} ({pct}%)<button type="button" onClick={() => removeBudget(b.id).catch((e) => toast.error(errMsg(e)))} aria-label="বাজেট মুছুন" className="text-gray-400 hover:text-rose-600"><Trash2 className="h-3.5 w-3.5" /></button></span></div>
              <ProgressBar pct={pct} tone={over ? 'danger' : warn ? 'warn' : undefined} />
              {(warn || over) && <p className={`flex items-center gap-1 text-[11px] ${over ? 'text-rose-600' : 'text-amber-600'}`}><AlertTriangle className="h-3.5 w-3.5" />{over ? 'বাজেট সীমা অতিক্রম করেছে!' : 'সতর্কতা: ৮০% বাজেট ব্যবহৃত হয়েছে।'}</p>}
            </div>
          )
        })}
      </div>
    </Section>
  )
}
