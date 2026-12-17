import { useState } from 'react'
import { ArrowDownLeft, ArrowUpRight, BookOpen, ChevronDown, Eye, EyeOff, HandCoins, PiggyBank, PlusCircle, MinusCircle, Users, Wallet, Repeat, Check, SkipForward, Sparkles } from 'lucide-react'
import { Badge, ProgressBar } from '../ui/Feedback'
import { Ring } from '../charts/Charts'
import { notify } from '../ui/toastApi'
import { useMoney, useHideBalance } from '../../hooks/useMoney'
import { api, errMsg } from '../../services/api'
import { invalidate } from '../../lib/query'
import { fmtDate } from '../../utils/dates'
import { percent } from '../../utils/format'

const COLLAPSE_KEY = 'hk_dash_collapsed'
const readCollapsed = () => { try { return JSON.parse(localStorage.getItem(COLLAPSE_KEY) || '{}') } catch { return {} } }

// Collapsible dashboard card (state remembered on this device).
export function SectionCard({ id, title, action, children }) {
  const [closed, setClosed] = useState(() => !!readCollapsed()[id])
  const toggle = () => { const c = !closed; setClosed(c); try { localStorage.setItem(COLLAPSE_KEY, JSON.stringify({ ...readCollapsed(), [id]: c })) } catch { /* storage unavailable */ } }
  return (
    <section className="card p-4" aria-label={title}>
      <div className="flex items-center justify-between">
        <button type="button" onClick={toggle} className="flex items-center gap-1.5 text-sm font-bold" aria-expanded={!closed}><ChevronDown className={`h-4 w-4 transition ${closed ? '-rotate-90' : ''}`} />{title}</button>
        {!closed && action}
      </div>
      {!closed && <div className="mt-3">{children}</div>}
    </section>
  )
}

export function BalanceCard({ balance }) {
  const money = useMoney()
  const [hidden, toggle] = useHideBalance()
  return (
    <div className="space-y-3 rounded-2xl bg-brand-600 p-5 text-white shadow-sm dark:bg-brand-900">
      <div className="flex items-start justify-between">
        <div><p className="text-xs text-brand-100">বর্তমান ব্যক্তিগত ব্যালেন্স</p><h2 className="mt-0.5 text-3xl font-bold tracking-tight">{money(balance.total, hidden)}</h2><p className="text-[11px] text-brand-100">ব্যবহারযোগ্য (সঞ্চয় বাদে): {money(balance.available, hidden)}</p></div>
        <button type="button" onClick={toggle} className="rounded-xl bg-white/15 p-2.5 hover:bg-white/25" aria-label="ব্যালেন্স দেখান/লুকান">{hidden ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}</button>
      </div>
      <div className="flex gap-2 overflow-x-auto border-t border-white/15 pt-3 text-xs">
        {balance.accounts.map((a) => <div key={a._id} className="shrink-0 rounded-xl bg-black/15 px-3 py-2"><p className="text-[11px] text-brand-100">{a.name}</p><p className="font-semibold">{money(a.balance, hidden)}</p></div>)}
        <div className="shrink-0 rounded-xl bg-black/15 px-3 py-2"><p className="flex items-center gap-1 text-[11px] text-brand-100"><PiggyBank className="h-3 w-3" />সঞ্চয়</p><p className="font-semibold">{money(balance.savings, hidden)}</p></div>
      </div>
    </div>
  )
}

export function SummaryCards({ totals, prev }) {
  const money = useMoney()
  const delta = (cur, old) => (old ? Math.round(((cur - old) / old) * 100) : null)
  const cards = [['মোট আয়', totals.income, 'text-brand-600', ArrowDownLeft, delta(totals.income, prev.income), true], ['মোট ব্যয়', totals.expense, 'text-rose-600', ArrowUpRight, delta(totals.expense, prev.expense), false], ['নিট', totals.net, totals.net >= 0 ? 'text-brand-600' : 'text-rose-600', Wallet, null, true]]
  return (
    <div className="grid grid-cols-3 gap-2.5">
      {cards.map(([l, v, c, I, d, upGood]) => (
        <div key={l} className="rounded-xl bg-gray-50 p-3 text-center dark:bg-gray-800/60"><I className={`mx-auto mb-1 h-4 w-4 ${c}`} /><p className="text-[10px] text-gray-500">{l}</p><p className={`truncate text-sm font-bold ${c}`}>{money(v)}</p>
          {d !== null && <p className={`text-[10px] ${(d >= 0) === upGood ? 'text-brand-600' : 'text-rose-600'}`}>{d >= 0 ? '▲' : '▼'} {Math.abs(d)}%</p>}</div>
      ))}
    </div>
  )
}

export function Insights({ dash }) {
  const money = useMoney()
  const list = []
  const top = dash.expenseCategories[0]
  if (top && dash.totals.expense > 0) list.push(`সবচেয়ে বেশি খরচ "${top.name}" — মোট ব্যয়ের ${percent(top.value, dash.totals.expense)}% (${money(top.value)})।`)
  if (dash.prev.totals.expense > 0) { const d = Math.round(((dash.totals.expense - dash.prev.totals.expense) / dash.prev.totals.expense) * 100); list.push(`আগের সমান সময়ের তুলনায় খরচ ${Math.abs(d)}% ${d >= 0 ? 'বেড়েছে' : 'কমেছে'}।`) }
  if (dash.totals.income > 0) list.push(`এই সময়ে আয়ের ${Math.max(0, percent(dash.totals.net, dash.totals.income))}% সাশ্রয় হয়েছে।`)
  if (!list.length) return null
  return <div className="mt-3 space-y-1.5 rounded-xl bg-brand-50 p-3 text-[12px] dark:bg-brand-900/20">{list.slice(0, 3).map((t) => <p key={t} className="flex gap-1.5"><Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-600" />{t}</p>)}</div>
}

export function Comparison({ data }) {
  const money = useMoney()
  const rows = [['আয়', 'income', true], ['ব্যয়', 'expense', false], ['সঞ্চয় জমা', 'savings', true]]
  return (
    <div className="grid grid-cols-3 gap-2.5 text-center">
      {rows.map(([l, k, upGood]) => {
        const cur = data.current[k]; const prv = data.previous[k]
        const d = prv ? Math.round(((cur - prv) / Math.abs(prv)) * 100) : null
        return (
          <div key={k} className="rounded-xl bg-gray-50 p-3 dark:bg-gray-800/60"><p className="text-[10px] text-gray-500">{l}</p><p className="text-sm font-bold">{money(cur)}</p><p className="text-[10px] text-gray-400">গত মাস {money(prv)}</p>
            {d !== null && <p className={`text-[10px] font-semibold ${(d >= 0) === upGood ? 'text-brand-600' : 'text-rose-600'}`}>{d >= 0 ? '▲' : '▼'} {Math.abs(d)}%</p>}</div>
        )
      })}
    </div>
  )
}

export function BudgetRings({ items, onManage }) {
  const money = useMoney()
  if (!items.length) return <p className="text-center text-xs text-gray-400">চলতি সময়ের কোনো বাজেট নেই। <button type="button" className="font-semibold text-brand-600" onClick={onManage}>বাজেট সেট করুন</button></p>
  return <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">{items.map((b) => <Ring key={b._id} pct={b.pct} label={b.label} sub={b.remaining >= 0 ? `বাকি ${money(b.remaining)}` : `${money(-b.remaining)} বেশি`} />)}</div>
}

export function Goals({ items, onManage }) {
  const money = useMoney()
  if (!items.length) return <p className="text-center text-xs text-gray-400">কোনো সঞ্চয় লক্ষ্য নেই। <button type="button" className="font-semibold text-brand-600" onClick={onManage}>লক্ষ্য তৈরি করুন</button></p>
  return <div className="space-y-3">{items.map((g) => <div key={g._id} className="text-xs"><div className="mb-1 flex justify-between"><span className="font-semibold">{g.name}</span><span>{money(g.saved)} / {money(g.target)} ({g.pct}%)</span></div><ProgressBar pct={g.pct} /></div>)}</div>
}

export function DebtCards({ debts, onOpen }) {
  const money = useMoney()
  return (
    <div className="grid grid-cols-2 gap-2.5">
      <button type="button" onClick={onOpen} className="rounded-xl bg-emerald-50 p-3 text-start dark:bg-emerald-900/20"><p className="text-[11px] text-gray-500">আমি পাবো</p><p className="text-lg font-bold text-brand-600">{money(debts.receivable)}</p></button>
      <button type="button" onClick={onOpen} className="rounded-xl bg-rose-50 p-3 text-start dark:bg-rose-900/20"><p className="text-[11px] text-gray-500">আমাকে দিতে হবে</p><p className="text-lg font-bold text-rose-600">{money(debts.payable)}</p></button>
    </div>
  )
}

export function QuickActions({ onIncome, onExpense, onDeposit, onGroupExpense, onKitab, onDebt }) {
  const items = [['আয় যোগ', PlusCircle, 'text-brand-600', onIncome], ['খরচ যোগ', MinusCircle, 'text-rose-600', onExpense], ['ফান্ডে জমা', Wallet, 'text-indigo-600', onDeposit], ['গ্রুপ খরচ', Users, 'text-sky-600', onGroupExpense], ['কিতাব এন্ট্রি', BookOpen, 'text-purple-600', onKitab], ['ধার/দেনা', HandCoins, 'text-amber-600', onDebt]]
  return (
    <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-6">
      {items.map(([l, I, c, fn]) => <button key={l} type="button" onClick={fn} className="card flex flex-col items-center gap-1.5 p-3 transition active:scale-95"><I className={`h-5 w-5 ${c}`} /><span className="text-[11px] font-semibold">{l}</span></button>)}
    </div>
  )
}

export function DueRecurring({ due }) {
  const money = useMoney()
  const [busy, setBusy] = useState('')
  if (!due.length) return null
  const run = async (r, path, ok) => { setBusy(r._id); try { await api.post(`/recurring/${r._id}/${path}`); invalidate('plan', 'tx', 'acc', 'dash'); notify.success(ok) } catch (e) { notify.error(errMsg(e)) } finally { setBusy('') } }
  return (
    <div className="space-y-2 rounded-2xl border border-amber-200 bg-amber-50 p-3.5 dark:border-amber-800 dark:bg-amber-950/30">
      <p className="flex items-center gap-1.5 text-xs font-bold text-amber-800 dark:text-amber-300"><Repeat className="h-4 w-4" />নিয়মিত লেনদেনের রিমাইন্ডার ({due.length})</p>
      {due.map((r) => (
        <div key={r._id} className="flex items-center justify-between gap-2 rounded-xl bg-white p-2.5 text-xs dark:bg-gray-900">
          <div className="min-w-0"><p className="truncate font-semibold">{r.description}</p><p className="text-gray-500">{fmtDate(r.nextDueDate)} • {money(r.amount)}</p></div>
          <div className="flex shrink-0 gap-1.5">
            <button type="button" disabled={busy === r._id} onClick={() => run(r, 'skip', 'এড়িয়ে যাওয়া হয়েছে')} className="btn btn-ghost !px-2.5 !py-1.5 text-xs" aria-label="এড়িয়ে যান"><SkipForward className="h-3.5 w-3.5" /></button>
            <button type="button" disabled={busy === r._id} onClick={() => run(r, 'confirm', 'লেনদেন যুক্ত হয়েছে')} className="btn btn-primary !px-3 !py-1.5 text-xs"><Check className="h-3.5 w-3.5" />যুক্ত করুন</button>
          </div>
        </div>
      ))}
    </div>
  )
}

export const StatusBadge = ({ status }) => <Badge tone={status === 'archived' ? 'gray' : status === 'deleted' ? 'red' : 'green'}>{status === 'archived' ? 'আর্কাইভ' : status === 'deleted' ? 'মুছে ফেলা' : 'সক্রিয়'}</Badge>
