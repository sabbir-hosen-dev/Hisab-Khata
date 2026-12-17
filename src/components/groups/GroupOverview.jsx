import { Badge, Section } from '../ui/Feedback'
import Avatar from '../ui/Avatar'
import { useMoney } from '../../hooks/useMoney'
import { useApp } from '../../contexts/AppContext'

export default function GroupOverview({ summary, members, meId, canAct, onSettle }) {
  const money = useMoney()
  const { settings } = useApp()
  const show = settings.groupPrefs.showMemberBalances
  const nameOf = (u) => summary?.nameOf?.[u] || 'সদস্য'
  const me = summary.members[meId]
  const w = summary.wallet
  const cards = [['ওয়ালেট ব্যালেন্স', w.balance, 'text-brand-600'], ['মোট জমা', w.deposits, ''], ['মোট খরচ', summary.totals.expenses, 'text-rose-600'], ['বকেয়া মেটানো বাকি', summary.outstanding, 'text-amber-600']]
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">{cards.map(([l, v, c]) => <div key={l} className="card p-3 text-center"><p className="text-[11px] text-gray-500">{l}</p><p className={`mt-0.5 text-base font-bold ${c}`}>{money(v)}</p></div>)}</div>
      <p className="text-center text-[11px] text-gray-500">ওয়ালেট = জমা {money(w.deposits)} − উত্তোলন {money(w.withdrawals)} − ওয়ালেট খরচ {money(w.walletExpenses)} + রিফান্ড {money(w.refunds)}। সদস্যদের মধ্যকার পাওনা-দেনা ওয়ালেট থেকে আলাদা।</p>
      {me && (
        <div className="card p-4 text-center"><p className="text-xs text-gray-500">আমার বর্তমান অবস্থান</p>
          <p className={`text-2xl font-bold ${me.net > 0 ? 'text-brand-600' : me.net < 0 ? 'text-rose-600' : ''}`}>{me.net > 0 ? `পাবো ${money(me.net)}` : me.net < 0 ? `দেবো ${money(-me.net)}` : 'সব মিটে গেছে'}</p>
          <p className="mt-1 text-[11px] text-gray-500">জমা {money(me.deposited)} • উত্তোলন {money(me.withdrawn)} • নিজের পকেট থেকে {money(me.paidPocket)} • খরচের অংশ {money(me.netShare)}</p></div>
      )}
      <Section title="কে কাকে কত দেবে">
        {summary.suggestions.length === 0 ? <p className="card p-4 text-center text-xs text-gray-500">সব হিসাব মিটে গেছে।</p> : (
          <div className="space-y-2">{summary.suggestions.map((s, i) => (
            <div key={i} className="card flex items-center justify-between gap-2 p-3 text-xs">
              <p className="min-w-0"><b className="text-rose-600">{nameOf(s.from)}</b> → <b className="text-brand-600">{nameOf(s.to)}</b>: <b>{money(s.amount)}</b> <Badge tone={(summary.members[s.from]?.settlePaid || 0) > 0 ? 'amber' : 'red'}>{(summary.members[s.from]?.settlePaid || 0) > 0 ? 'আংশিক পরিশোধ' : 'বাকি'}</Badge></p>
              {canAct && <button type="button" className="btn btn-primary !px-3 !py-1.5 text-xs" onClick={() => onSettle(s)}>পরিশোধ</button>}
            </div>))}</div>
        )}
      </Section>
      {show && (
        <Section title="সদস্যদের হিসাব">
          <div className="card divide-y divide-gray-100 dark:divide-gray-800">
            {members.filter((m) => m.status === 'active').map((m) => { const s = summary.members[m.userId] || { deposited: 0, withdrawn: 0, paidPocket: 0, netShare: 0, net: 0 }
              return (
                <div key={m.userId} className="flex items-center gap-3 p-3 text-xs"><Avatar src={m.photoURL} name={m.name} size="sm" />
                  <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{m.name}</p><p className="text-[11px] text-gray-500">জমা {money(s.deposited)} • পকেট {money(s.paidPocket)} • অংশ {money(s.netShare)}</p></div>
                  <b className={s.net > 0 ? 'text-brand-600' : s.net < 0 ? 'text-rose-600' : 'text-gray-400'}>{s.net > 0 ? `পাবে ${money(s.net)}` : s.net < 0 ? `দেবে ${money(-s.net)}` : 'সমান'}</b></div>) })}
          </div>
        </Section>
      )}
    </div>
  )
}
