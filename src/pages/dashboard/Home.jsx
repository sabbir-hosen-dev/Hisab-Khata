import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { useBudgets, useCategories, useDebts, useGoals, usePersonalTransactions, useRecurring } from '../../hooks/usePersonal'
import { useGroupLedgers, useMyGroups } from '../../hooks/useGroups'
import { usePersonalActions } from '../../hooks/usePersonalActions'
import { useMoney } from '../../hooks/useMoney'
import { BalanceCard, DueRecurring, GroupOverview, PeriodFilter, QuickActions, StatsGrid } from '../../components/dashboard/DashboardParts'
import { CategoryPie, IncomeExpenseChart } from '../../components/charts/Charts'
import TxForm from '../../components/transactions/TxForm'
import TxList from '../../components/transactions/TxList'
import TxDetails from '../../components/transactions/TxDetails'
import Modal from '../../components/ui/Modal'
import { Empty, ErrorState, Section, Skeleton, ProgressBar } from '../../components/ui/Feedback'
import { activeOnly, categoryBreakdown, currentBalance, debtTotals, filterRange, incomeExpenseSeries, savingsTotal, totalsOf } from '../../utils/finance'
import { monthKey, periodRange, previousMonthRange, todayStr, fmtDate } from '../../utils/dates'
import { confirmRecurring, skipRecurring } from '../../services/planning/planningService'
import { percent } from '../../utils/format'

export default function Home() {
  const { user, profile } = useAuth()
  const uid = user.uid
  const nav = useNavigate()
  const money = useMoney()
  const tx = usePersonalTransactions(uid)
  const debts = useDebts(uid)
  const goals = useGoals(uid)
  const recurring = useRecurring(uid)
  const budgets = useBudgets(uid)
  const cats = useCategories(uid)
  const my = useMyGroups(uid)
  const gIds = useMemo(() => my.groups.map((g) => g.id), [my.groups])
  const gl = useGroupLedgers(gIds)
  const actions = usePersonalActions({ uid, profile, transactions: tx.data, budgets: budgets.data })

  const [period, setPeriod] = useState('month')
  const [custom, setCustom] = useState({ from: '', to: '' })
  const [form, setForm] = useState(null)
  const [sel, setSel] = useState(null)
  const [edit, setEdit] = useState(null)
  const [picker, setPicker] = useState(null)

  const range = useMemo(() => periodRange(period, custom), [period, custom])
  const all = useMemo(() => activeOnly(tx.data || []), [tx.data])
  const inPeriod = useMemo(() => filterRange(all, range), [all, range])
  const totals = useMemo(() => totalsOf(inPeriod), [inPeriod])
  const savings = savingsTotal(goals.data || [])
  const balance = currentBalance(all, savings)
  const dt = debtTotals(debts.data || [])
  const compare = useMemo(() => {
    const thisM = totalsOf(filterRange(all, periodRange('month'))).expense
    const prev = totalsOf(filterRange(all, previousMonthRange())).expense
    if (!prev) return null
    return { prev, diff: thisM - prev, pct: percent(Math.abs(thisM - prev), prev) }
  }, [all])
  const due = useMemo(() => (recurring.data || []).filter((r) => r.active && r.nextDueDate <= todayStr()), [recurring.data])
  const month = monthKey(todayStr())
  const alerts = useMemo(() => (budgets.data || []).filter((b) => b.month === month).map((b) => {
    const spent = all.filter((t) => t.type === 'expense' && t.date?.startsWith(month) && (b.category === 'all' || t.category === b.category)).reduce((a, t) => a + t.amount, 0)
    return { ...b, spent, pct: percent(spent, b.limitAmount) }
  }).filter((b) => b.pct >= 80), [budgets.data, all, month])
  const groupNames = useMemo(() => Object.fromEntries(my.groups.map((g) => [g.id, g.name])), [my.groups])
  const recentGroup = useMemo(() => Object.entries(gl.ledgers).flatMap(([gid, v]) => v.entries.filter((e) => ['deposit', 'expense', 'settlement'].includes(e.type)).map((e) => ({ ...e, gid }))).sort((a, b) => (b.createdMs || 0) - (a.createdMs || 0)).slice(0, 5), [gl.ledgers])

  if (tx.error) return <ErrorState error={tx.error} onRetry={tx.retry} />
  if (tx.loading || goals.loading) return <Skeleton rows={4} h="h-24" />

  const pickGroup = (kind) => (my.groups.length === 1 ? nav(`/groups/${my.groups[0].id}?add=${kind}`) : my.groups.length ? setPicker(kind) : nav('/groups'))
  return (
    <div className="space-y-4">
      <BalanceCard balance={balance} savings={savings} receivable={dt.receivable} payable={dt.payable} />
      <QuickActions onIncome={() => setForm('income')} onExpense={() => setForm('expense')} onDeposit={() => pickGroup('deposit')} onGroupExpense={() => pickGroup('expense')} onDebt={() => nav('/personal?tab=debts&add=1')} onSavings={() => nav('/personal?tab=plan')} />
      <DueRecurring due={due} onConfirm={(r) => confirmRecurring(uid, r)} onSkip={skipRecurring} />
      {alerts.map((b) => (
        <div key={b.id} className={`rounded-2xl border p-3 text-xs ${b.pct >= 100 ? 'border-rose-200 bg-rose-50 dark:bg-rose-950/20' : 'border-amber-200 bg-amber-50 dark:bg-amber-950/20'}`}>
          <p className="mb-1.5 font-semibold">{b.categoryName}: {money(b.spent)} / {money(b.limitAmount)} ({b.pct}%) — {b.pct >= 100 ? 'বাজেট সীমা অতিক্রম করেছে!' : '৮০% বাজেট ব্যবহৃত হয়েছে।'}</p>
          <ProgressBar pct={b.pct} tone={b.pct >= 100 ? 'danger' : 'warn'} />
        </div>
      ))}
      <PeriodFilter period={period} custom={custom} onPeriod={setPeriod} onCustom={setCustom} />
      <StatsGrid income={totals.income} expense={totals.expense} net={totals.net} compare={period === 'month' ? compare : null} />
      <div className="grid gap-4 md:grid-cols-2">
        <IncomeExpenseChart series={incomeExpenseSeries(inPeriod, range)} />
        <CategoryPie data={categoryBreakdown(inPeriod, 'expense')} />
      </div>
      <Section title="আমার গ্রুপ" action={<Link to="/groups" className="text-xs font-medium text-brand-600">সব দেখুন</Link>}>
        {my.groups.length ? <GroupOverview groups={my.groups} ledgers={gl.ledgers} uid={uid} /> : <Empty text="কোনো গ্রুপে যুক্ত নেই।" action={<Link to="/groups" className="btn btn-primary">গ্রুপ তৈরি / যোগ দিন</Link>} />}
      </Section>
      {recentGroup.length > 0 && (
        <Section title="সাম্প্রতিক গ্রুপ লেনদেন">
          <div className="card divide-y divide-gray-100 dark:divide-gray-800">
            {recentGroup.map((e) => (
              <Link key={e.id} to={`/groups/${e.gid}`} className="flex items-center justify-between px-3.5 py-2.5 text-sm">
                <div className="min-w-0"><p className="truncate font-medium">{e.description}</p><p className="text-[11px] text-gray-500">{groupNames[e.gid]} • {e.type === 'deposit' ? 'জমা' : e.type === 'expense' ? 'খরচ' : 'Settlement'} • {fmtDate(e.date)}</p></div>
                <b className={e.type === 'deposit' ? 'text-brand-600' : 'text-rose-600'}>{money(e.amount)}</b>
              </Link>
            ))}
          </div>
        </Section>
      )}
      <Section title="সাম্প্রতিক ব্যক্তিগত লেনদেন" action={<Link to="/personal" className="text-xs font-medium text-brand-600">সব দেখুন</Link>}>
        <TxList items={all.slice(0, 6)} categories={cats} onSelect={setSel} pageSize={6} emptyText="এখনো কোনো লেনদেন যোগ করা হয়নি।" />
      </Section>
      {form && <TxForm type={form} categories={cats} onSave={actions.add} onClose={() => setForm(null)} />}
      {sel && !edit && <TxDetails t={sel} onClose={() => setSel(null)} onEdit={() => setEdit(sel)} onTrash={() => actions.trash(sel)} onRestore={() => actions.restore(sel)} />}
      {edit && <TxForm initial={edit} categories={cats} onSave={(p) => actions.edit(edit, p)} onClose={() => { setEdit(null); setSel(null) }} />}
      {picker && (
        <Modal title="গ্রুপ নির্বাচন করুন" onClose={() => setPicker(null)}>
          <div className="space-y-2">{my.groups.map((g) => <button key={g.id} type="button" className="btn btn-ghost w-full justify-start" onClick={() => nav(`/groups/${g.id}?add=${picker}`)}>{g.name}</button>)}</div>
        </Modal>
      )}
    </div>
  )
}
