import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Filter } from 'lucide-react'
import { useApp } from '../../contexts/AppContext'
import { useQuery } from '../../lib/query'
import { api } from '../../services/api'
import { useMoney } from '../../hooks/useMoney'
import { useT } from '../../hooks/useT'
import FilterSheet, { EMPTY_FILTERS, countActive, filtersToQuery } from '../../components/transactions/FilterSheet'
import TxForm from '../../components/transactions/TxForm'
import TxList from '../../components/transactions/TxList'
import TxDetails from '../../components/transactions/TxDetails'
import Modal from '../../components/ui/Modal'
import CustomSelect from '../../components/ui/CustomSelect'
import { Field, Segmented } from '../../components/ui/Form'
import { Chips } from '../../components/ui/Form'
import { Empty, ErrorState, Skeleton } from '../../components/ui/Feedback'
import { BalanceCard, BudgetRings, Comparison, DebtCards, DueRecurring, Goals, Insights, QuickActions, SectionCard, StatusBadge, SummaryCards } from '../../components/dashboard/Parts'
import { CashflowChart, Donut, Heatmap, SimpleBars, TrendChart } from '../../components/charts/Charts'
import { periodRange, todayStr, fmtDate, periodLabel } from '../../utils/dates'

const PERSONAL = ['balance', 'summary', 'trend', 'breakdown', 'cashflow', 'budget', 'savings', 'debts', 'heatmap', 'comparison', 'recent']
const GRAINS = [['', 'অটো'], ['day', 'দিন'], ['week', 'সপ্তাহ'], ['month', 'মাস'], ['year', 'বছর']]

function DayModal({ date, onClose, accounts }) {
  const [sel, setSel] = useState(null)
  const q = useQuery(['tx', 'day', date], () => api.get('/transactions', { from: date, to: date, limit: 50 }))
  return (
    <Modal title={`${fmtDate(date)} এর লেনদেন`} onClose={onClose}>
      {q.error && !q.data ? <ErrorState error={q.error} onRetry={q.refetch} /> : q.loading ? <Skeleton rows={2} /> : (q.data?.items || []).length === 0 ? <Empty text="এই দিনে কোনো লেনদেন নেই।" /> : <TxList items={q.data.items} accounts={accounts} onSelect={setSel} />}
      {sel && <TxDetails t={sel} accounts={accounts} onClose={() => setSel(null)} />}
    </Modal>
  )
}
function GroupPick({ kind, groups, onClose }) {
  const nav = useNavigate()
  const open = groups.filter((g) => g.status === 'active' && !g.former)
  return (
    <Modal title="গ্রুপ নির্বাচন করুন" onClose={onClose}>
      {open.length === 0 ? <Empty text="কোনো সক্রিয় গ্রুপ নেই।" action={<Link to="/groups" className="btn btn-primary">গ্রুপ তৈরি করুন</Link>} /> : <div className="space-y-2">{open.map((g) => <button key={g._id} type="button" className="btn btn-ghost w-full justify-start" onClick={() => nav(`/groups/${g._id}?add=${kind}`)}>{g.name}</button>)}</div>}
    </Modal>
  )
}

export default function Home() {
  const { settings, profile } = useApp()
  const money = useMoney()
  const t = useT()
  const nav = useNavigate()
  const defaults = useMemo(() => ({ ...EMPTY_FILTERS, period: settings.dashboard.range, system: 'all', groupId: '', ledgerId: '', memberId: '' }), [settings.dashboard.range])
  const [f, setF] = useState(defaults)
  const [grain, setGrain] = useState('')
  const [incomeView, setIncomeView] = useState(false)
  const [sheet, setSheet] = useState(false)
  const [form, setForm] = useState(null)
  const [pick, setPick] = useState(null)
  const [day, setDay] = useState('')
  const [sel, setSel] = useState(null)

  const range = periodRange(f.period, { from: f.from, to: f.to })
  const base = filtersToQuery(f)
  const query = { ...base, from: base.from || '2000-01-01', to: base.to || todayStr(), grain: grain || undefined, weekStart: settings.region.firstDayOfWeek }
  const personalOn = f.system === 'all' || f.system === 'personal'
  const dash = useQuery(['dash', query], () => api.get('/reports/dashboard', query), { enabled: personalOn })
  const groups = useQuery(['group', 'list'], () => api.get('/groups'))
  const ledgers = useQuery(['kitab', 'ledgers', 'all'], () => api.get('/kitab/ledgers'), { enabled: f.system === 'all' || f.system === 'kitab' })
  const overview = useQuery(['kitab', 'overview'], () => api.get('/kitab/overview'), { enabled: f.system === 'all' || f.system === 'kitab' })
  const recurring = useQuery(['plan', 'recurring'], () => api.get('/recurring'))
  const accounts = useQuery(['acc'], () => api.get('/accounts'))
  const accMap = useMemo(() => Object.fromEntries((accounts.data?.items || []).map((a) => [a._id, a.name])), [accounts.data])
  const activeGroups = (groups.data?.items || []).filter((g) => g.status === 'active')
  const groupId = f.groupId || activeGroups[0]?._id || ''
  const gsum = useQuery(['group', 'sum', groupId], () => api.get(`/groups/${groupId}/summary`), { enabled: !!groupId && (f.system === 'all' || f.system === 'group') })
  const due = (recurring.data?.items || []).filter((r) => r.due)
  const active = countActive(f, defaults) + (f.system !== 'all' ? 1 : 0) + (f.groupId ? 1 : 0) + (f.ledgerId ? 1 : 0)
  const d = dash.data

  const sections = settings.dashboard.sections.filter((s) => s.visible && (f.system === 'all' || (f.system === 'personal' && PERSONAL.includes(s.id)) || (f.system === 'group' && s.id === 'groups') || (f.system === 'kitab' && s.id === 'kitab')))
  const renderers = {
    balance: () => d && <BalanceCard balance={d.balance} />,
    summary: () => d && <SectionCard id="summary" title="সারসংক্ষেপ"><SummaryCards totals={d.totals} prev={d.prev.totals} /><Insights dash={d} /></SectionCard>,
    trend: () => d && (
      <SectionCard id="trend" title="আয় বনাম ব্যয়" action={<span className="text-[10px] text-gray-400">ধূসর রেখা = আগের সময়</span>}>
        <div className="mb-2"><Chips options={GRAINS} value={grain} onChange={setGrain} /></div>
        <TrendChart series={d.series} prev={d.prev.series} />
      </SectionCard>
    ),
    breakdown: () => d && (
      <SectionCard id="breakdown" title="ক্যাটাগরি বিশ্লেষণ">
        <Segmented className="mb-3" value={incomeView ? 'income' : 'expense'} onChange={(v) => setIncomeView(v === 'income')} options={[['expense', 'ব্যয়', 'danger'], ['income', 'আয়']]} />
        <Donut data={incomeView ? d.incomeCategories : d.expenseCategories} total={incomeView ? d.totals.income : d.totals.expense} centerLabel={incomeView ? 'মোট আয়' : 'মোট ব্যয়'}
          onSlice={(s) => nav(`/personal?tab=tx&category=${encodeURIComponent(s.name)}${range.from ? `&from=${range.from}&to=${range.to}` : ''}`)} />
      </SectionCard>
    ),
    cashflow: () => d && <SectionCard id="cashflow" title="ক্যাশ ফ্লো (শেষ ৬ মাস)"><CashflowChart data={d.cashflow} /></SectionCard>,
    budget: () => d && <SectionCard id="budget" title="বাজেট"><BudgetRings items={d.budgets} onManage={() => nav('/personal?tab=plan')} /></SectionCard>,
    savings: () => d && <SectionCard id="savings" title="সঞ্চয় লক্ষ্য"><Goals items={d.goals} onManage={() => nav('/personal?tab=plan')} /></SectionCard>,
    debts: () => d && <SectionCard id="debts" title="ধার-দেনা"><DebtCards debts={d.debts} onOpen={() => nav('/personal?tab=debts')} /></SectionCard>,
    heatmap: () => d && <SectionCard id="heatmap" title="খরচের হিটম্যাপ"><Heatmap data={d.heatmap} from={base.from} to={base.to || todayStr()} onDay={setDay} /></SectionCard>,
    comparison: () => d && <SectionCard id="comparison" title="এই মাস বনাম গত মাস"><Comparison data={d.comparison} /></SectionCard>,
    groups: () => (
      <SectionCard id="groups" title="গ্রুপ হিসাব" action={<Link to="/groups" className="text-xs font-medium text-brand-600">সব দেখুন</Link>}>
        {groups.error && !groups.data ? <ErrorState error={groups.error} onRetry={groups.refetch} /> : groups.loading ? <Skeleton rows={1} /> : activeGroups.length === 0 ? <Empty text="কোনো সক্রিয় গ্রুপ নেই।" action={<Link to="/groups" className="btn btn-primary">গ্রুপ তৈরি / যোগ দিন</Link>} /> : (
          <div className="space-y-3">
            <div className="grid gap-2.5 sm:grid-cols-2">{activeGroups.filter((g) => !f.groupId || g._id === f.groupId).map((g) => (
              <Link key={g._id} to={`/groups/${g._id}`} className="rounded-xl bg-gray-50 p-3 transition hover:shadow-md dark:bg-gray-800/60">
                <div className="flex items-center justify-between"><p className="truncate text-sm font-bold">{g.name}</p><StatusBadge status={g.status} /></div>
                <div className="mt-2 grid grid-cols-3 gap-1 text-center text-[11px]"><div><p className="text-gray-500">ওয়ালেট</p><p className="font-bold text-brand-600">{money(g.wallet)}</p></div><div><p className="text-gray-500">আমার জমা</p><p className="font-bold">{money(g.me.deposited)}</p></div><div><p className="text-gray-500">{g.me.net >= 0 ? 'পাবো' : 'দেবো'}</p><p className={`font-bold ${g.me.net >= 0 ? 'text-brand-600' : 'text-rose-600'}`}>{money(Math.abs(g.me.net))}</p></div></div>
              </Link>))}</div>
            {gsum.data && (
              <div><p className="mb-1 text-xs font-bold text-gray-500">সদস্যভিত্তিক জমা ও খরচের অংশ</p>
                <SimpleBars keys={[{ key: 'জমা', label: 'জমা' }, { key: 'অংশ', label: 'খরচের অংশ' }]}
                  data={Object.entries(gsum.data.members).filter(([u]) => !f.memberId || u === f.memberId).map(([u, m]) => ({ name: (gsum.data.nameOf[u] || 'সদস্য').split(' ')[0], জমা: m.deposited, অংশ: m.netShare }))} /></div>
            )}
          </div>
        )}
      </SectionCard>
    ),
    kitab: () => (
      <SectionCard id="kitab" title="হিসাব কিতাব" action={<Link to="/kitab" className="text-xs font-medium text-brand-600">সব দেখুন</Link>}>
        {overview.error && !overview.data ? <ErrorState error={overview.error} onRetry={overview.refetch} /> : overview.loading ? <Skeleton rows={1} /> : !overview.data?.ledgers.length ? <Empty text="কোনো হিসাব নেই।" action={<Link to="/kitab" className="btn btn-primary">হিসাব তৈরি করুন</Link>} /> : (
          <div className="space-y-2">
            <p className="text-[11px] text-gray-500">প্রতিটি হিসাব আলাদা — এখানে কোনো যোগফল মেলানো হয় না।</p>
            {overview.data.ledgers.filter((l) => !f.ledgerId || l._id === f.ledgerId).map((l) => (
              <Link key={l._id} to={`/kitab/${l._id}`} className="flex items-center justify-between rounded-xl bg-gray-50 p-3 text-xs dark:bg-gray-800/60">
                <div className="min-w-0"><p className="truncate text-sm font-bold">{l.name}</p><p className="text-gray-500">দিয়েছি {money(l.given)} • ফেরত পেয়েছি {money(l.received)}</p></div>
                <b className={l.net > 0 ? 'text-brand-600' : l.net < 0 ? 'text-rose-600' : ''}>{l.net > 0 ? `পাবো ${money(l.net)}` : l.net < 0 ? `দেবো ${money(-l.net)}` : 'মিটে গেছে'}</b>
              </Link>
            ))}
          </div>
        )}
      </SectionCard>
    ),
    recent: () => d && (
      <SectionCard id="recent" title={t('recent')} action={<Link to="/personal" className="text-xs font-medium text-brand-600">সব দেখুন</Link>}>
        {d.recent.length === 0 ? <Empty text="এই সময়ে কোনো লেনদেন নেই।" /> : <TxList items={d.recent} accounts={accMap} onSelect={setSel} />}
      </SectionCard>
    ),
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0"><p className="text-xs text-gray-500">{t('hello')}</p><h2 className="truncate text-lg font-bold">{profile?.fullName}</h2></div>
        <button type="button" className="btn btn-ghost relative !px-3.5" onClick={() => setSheet(true)}><Filter className="h-4 w-4" />{t('filter')}{active > 0 && <span className="absolute -end-1 -top-1 rounded-full bg-brand-600 px-1.5 text-[10px] text-white">{active}</span>}</button>
      </div>
      <p className="text-[11px] text-gray-500">{periodLabel(f.period)}{range.from ? ` • ${fmtDate(range.from)} – ${fmtDate(range.to)}` : ''}</p>
      <QuickActions onIncome={() => setForm('income')} onExpense={() => setForm('expense')} onDeposit={() => setPick('deposit')} onGroupExpense={() => setPick('expense')} onKitab={() => nav('/kitab')} onDebt={() => nav('/personal?tab=debts&add=1')} />
      <DueRecurring due={due} />
      {personalOn && dash.error && !d && <ErrorState error={dash.error} onRetry={dash.refetch} />}
      {personalOn && dash.loading && <Skeleton rows={3} h="h-28" />}
      {sections.map((s) => { const r = renderers[s.id]?.(); return r ? <div key={s.id}>{r}</div> : null })}
      {sections.length === 0 && <Empty text="কোনো সেকশন দেখানো হচ্ছে না। সেটিংস → ড্যাশবোর্ড কাস্টমাইজ থেকে চালু করুন।" />}
      {sheet && (
        <FilterSheet initial={f} defaults={defaults} fields={['period', 'type', 'account', 'category', 'payment', 'amount']} onApply={setF} onClose={() => setSheet(false)}
          extra={(v, set) => (
            <>
              <Field label="সিস্টেম"><CustomSelect value={v.system} onChange={(x) => set({ system: x })} options={[{ value: 'all', label: 'সব' }, { value: 'personal', label: 'ব্যক্তিগত' }, { value: 'group', label: 'গ্রুপ' }, { value: 'kitab', label: 'হিসাব কিতাব' }]} /></Field>
              <Field label="গ্রুপ"><CustomSelect value={v.groupId} clearable allLabel="প্রথম সক্রিয় গ্রুপ" placeholder="গ্রুপ নির্বাচন" onChange={(x) => set({ groupId: x, memberId: '' })} options={activeGroups.map((g) => ({ value: g._id, label: g.name }))} /></Field>
              {gsum.data && <Field label="সদস্য"><CustomSelect value={v.memberId} clearable allLabel="সব সদস্য" placeholder="সব সদস্য" onChange={(x) => set({ memberId: x })} options={Object.keys(gsum.data.members).map((u) => ({ value: u, label: gsum.data.nameOf[u] || 'সদস্য' }))} /></Field>}
              <Field label="হিসাব কিতাব (খাতা)"><CustomSelect value={v.ledgerId} clearable allLabel="সব খাতা" placeholder="সব খাতা" onChange={(x) => set({ ledgerId: x })} options={(ledgers.data?.items || []).map((l) => ({ value: l._id, label: l.name }))} /></Field>
            </>
          )} />
      )}
      {form && <TxForm type={form} onClose={() => setForm(null)} />}
      {pick && <GroupPick kind={pick} groups={groups.data?.items || []} onClose={() => setPick(null)} />}
      {day && <DayModal date={day} accounts={accMap} onClose={() => setDay('')} />}
      {sel && <TxDetails t={sel} accounts={accMap} onClose={() => setSel(null)} />}
    </div>
  )
}
