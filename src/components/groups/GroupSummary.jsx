import { useMemo } from 'react'
import { Badge, Section } from '../ui/Feedback'
import Avatar from '../ui/Avatar'
import { CategoryPie, IncomeExpenseChart } from '../charts/Charts'
import { useMoney } from '../../hooks/useMoney'
import { categoryBreakdown, incomeExpenseSeries } from '../../utils/finance'

export default function GroupSummary({ ledger, members, meId, canAct, onSettle }) {
  const money = useMoney()
  const nameOf = (u) => members.find((m) => m.userId === u)?.name || 'সদস্য'
  const me = ledger.members[meId]
  const rows = members.filter((m) => m.status === 'active')
  const series = useMemo(() => incomeExpenseSeries(ledger.activeEntries.filter((e) => e.type === 'deposit' || e.type === 'expense').map((e) => ({ ...e, type: e.type === 'deposit' ? 'income' : 'expense' })), { from: '0000-01-01', to: '9999-12-31' }), [ledger])
  const pie = useMemo(() => categoryBreakdown(ledger.activeEntries.filter((e) => e.type === 'expense').map((e) => ({ ...e, categoryName: e.categoryName || 'অন্যান্য' })), 'expense'), [ledger])
  const cards = [['গ্রুপ ফান্ড ব্যালেন্স', ledger.pool, 'text-brand-600'], ['মোট জমা', ledger.totals.deposits, ''], ['মোট খরচ', ledger.totals.expenses, 'text-rose-600'], ['মোট Settlement', ledger.totals.settlements, 'text-sky-600']]
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">{cards.map(([l, v, c]) => <div key={l} className="card p-3 text-center"><p className="text-[11px] text-gray-500">{l}</p><p className={`mt-0.5 text-base font-bold ${c}`}>{money(v)}</p></div>)}</div>
      {me && (
        <div className="card p-4 text-center">
          <p className="text-xs text-gray-500">আমার বর্তমান অবস্থান</p>
          <p className={`text-2xl font-bold ${me.net > 0 ? 'text-brand-600' : me.net < 0 ? 'text-rose-600' : ''}`}>{me.net > 0 ? `পাবো ${money(me.net)}` : me.net < 0 ? `দেবো ${money(-me.net)}` : 'সব মিটে গেছে'}</p>
          <p className="mt-1 text-[11px] text-gray-500">জমা {money(me.deposited)} • নিজের পকেট থেকে {money(me.paidPocket)} • খরচের অংশ {money(me.share)}</p>
        </div>
      )}
      <Section title="কে কাকে কত দেবে">
        {ledger.suggestions.length === 0 ? <p className="card p-4 text-center text-xs text-gray-500">সব হিসাব মিটে গেছে।</p> : (
          <div className="space-y-2">{ledger.suggestions.map((s, i) => (
            <div key={i} className="card flex items-center justify-between gap-2 p-3 text-xs">
              <p className="min-w-0"><b className="text-rose-600">{nameOf(s.from)}</b> → <b className="text-brand-600">{nameOf(s.to)}</b>: <b>{money(s.amount)}</b> <Badge tone={(ledger.members[s.from]?.settlePaid || 0) > 0 ? 'amber' : 'red'}>{(ledger.members[s.from]?.settlePaid || 0) > 0 ? 'আংশিক পরিশোধ' : 'বাকি'}</Badge></p>
              {canAct && <button type="button" className="btn btn-primary !px-3 !py-1.5 text-xs" onClick={() => onSettle(s)}>পরিশোধ</button>}
            </div>))}</div>
        )}
      </Section>
      <Section title="সদস্যদের হিসাব">
        <div className="card divide-y divide-gray-100 dark:divide-gray-800">
          {rows.map((m) => { const s = ledger.members[m.userId] || { deposited: 0, share: 0, paid: 0, due: 0, net: 0 }
            return (
              <div key={m.userId} className="flex items-center gap-3 p-3 text-xs">
                <Avatar src={m.photoURL} name={m.name} size="sm" />
                <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{m.name}</p><p className="text-[11px] text-gray-500">জমা {money(s.deposited)} • মোট পরিশোধ {money(s.paid)} • অংশ {money(s.share)}</p></div>
                <b className={s.net > 0 ? 'text-brand-600' : s.net < 0 ? 'text-rose-600' : 'text-gray-400'}>{s.net > 0 ? `পাবে ${money(s.net)}` : s.net < 0 ? `দেবে ${money(-s.net)}` : 'সমান'}</b>
              </div>) })}
        </div>
      </Section>
      <div className="grid gap-4 md:grid-cols-2"><IncomeExpenseChart series={series.map((p) => ({ ...p }))} /><CategoryPie data={pie} title="গ্রুপের ক্যাটাগরি অনুযায়ী খরচ" /></div>
    </div>
  )
}
