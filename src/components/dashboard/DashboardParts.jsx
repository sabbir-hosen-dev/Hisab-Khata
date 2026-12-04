import { ArrowDownLeft, ArrowUpRight, Eye, EyeOff, HandCoins, PiggyBank, PlusCircle, MinusCircle, Users, Wallet, Repeat, Check, SkipForward } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Chips } from '../ui/Form'
import { Badge } from '../ui/Feedback'
import { useMoney } from '../../hooks/useMoney'
import { useTheme } from '../../contexts/ThemeContext'
import { PERIODS, fmtDate } from '../../utils/dates'
import { useState } from 'react'
import { useToast } from '../ui/Toast'
import { errMsg } from '../../services/firebase/guard'

export function BalanceCard({ balance, savings, receivable, payable }) {
  const money = useMoney()
  const { hideBalance, toggleHideBalance } = useTheme()
  return (
    <div className="space-y-3 rounded-2xl bg-brand-600 p-5 text-white shadow-sm dark:bg-brand-900">
      <div className="flex items-start justify-between">
        <div><p className="text-xs text-brand-100">বর্তমান ব্যক্তিগত ব্যালেন্স</p><h2 className="mt-0.5 text-3xl font-bold tracking-tight">{money(balance, hideBalance)}</h2></div>
        <button type="button" onClick={toggleHideBalance} className="rounded-xl bg-white/15 p-2.5 hover:bg-white/25" aria-label="ব্যালেন্স দেখান/লুকান">{hideBalance ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}</button>
      </div>
      <div className="grid grid-cols-3 gap-2 border-t border-white/15 pt-3 text-xs">
        {[['সঞ্চয়', savings, PiggyBank], ['আমি পাবো', receivable, HandCoins], ['দিতে হবে', payable, HandCoins]].map(([l, v, I]) => (
          <div key={l} className="rounded-xl bg-black/15 p-2"><div className="flex items-center gap-1 text-[11px] text-brand-100"><I className="h-3.5 w-3.5" />{l}</div><p className="mt-0.5 truncate font-semibold">{money(v, hideBalance)}</p></div>
        ))}
      </div>
    </div>
  )
}

export function PeriodFilter({ period, custom, onPeriod, onCustom, withAll = false }) {
  return (
    <div className="space-y-2">
      <Chips options={withAll ? [['all', 'সব'], ...PERIODS] : PERIODS} value={period} onChange={onPeriod} />
      {period === 'custom' && (
        <div className="grid grid-cols-2 gap-2">
          <input type="date" className="input" value={custom.from} max={custom.to || undefined} onChange={(e) => onCustom({ ...custom, from: e.target.value })} aria-label="শুরুর তারিখ" />
          <input type="date" className="input" value={custom.to} min={custom.from || undefined} onChange={(e) => onCustom({ ...custom, to: e.target.value })} aria-label="শেষ তারিখ" />
        </div>
      )}
    </div>
  )
}

export function StatsGrid({ income, expense, net, compare }) {
  const money = useMoney()
  const cards = [
    ['মোট আয়', income, 'text-brand-600', ArrowDownLeft], ['মোট ব্যয়', expense, 'text-rose-600', ArrowUpRight], ['নিট সঞ্চয়/ঘাটতি', net, net >= 0 ? 'text-brand-600' : 'text-rose-600', Wallet],
  ]
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-3 gap-2.5">
        {cards.map(([l, v, c, I]) => <div key={l} className="card p-3 text-center"><I className={`mx-auto mb-1 h-4 w-4 ${c}`} /><p className="text-[10px] text-gray-500">{l}</p><p className={`truncate text-sm font-bold ${c}`}>{money(v)}</p></div>)}
      </div>
      {compare && <p className="text-center text-[11px] text-gray-500">গত মাসের তুলনায় এই মাসের খরচ: <Badge tone={compare.diff > 0 ? 'red' : 'green'}>{compare.diff > 0 ? '▲' : '▼'} {Math.abs(compare.pct)}%</Badge> (গত মাস {money(compare.prev)})</p>}
    </div>
  )
}

export function QuickActions({ onIncome, onExpense, onDeposit, onGroupExpense, onDebt, onSavings }) {
  const items = [
    ['আয় যোগ', PlusCircle, 'text-brand-600', onIncome], ['খরচ যোগ', MinusCircle, 'text-rose-600', onExpense], ['ফান্ডে জমা', Wallet, 'text-indigo-600', onDeposit],
    ['গ্রুপ খরচ', Users, 'text-sky-600', onGroupExpense], ['ধার/দেনা', HandCoins, 'text-amber-600', onDebt], ['সঞ্চয়', PiggyBank, 'text-emerald-600', onSavings],
  ]
  return (
    <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-6">
      {items.map(([l, I, c, fn]) => <button key={l} type="button" onClick={fn} className="card flex flex-col items-center gap-1.5 p-3 transition active:scale-95"><I className={`h-5 w-5 ${c}`} /><span className="text-[11px] font-semibold">{l}</span></button>)}
    </div>
  )
}

export function DueRecurring({ due, onConfirm, onSkip }) {
  const money = useMoney()
  const toast = useToast()
  const [busy, setBusy] = useState('')
  if (!due.length) return null
  const run = async (r, fn, ok) => { setBusy(r.id); try { await fn(r); toast.success(ok) } catch (e) { toast.error(errMsg(e)) } finally { setBusy('') } }
  return (
    <div className="space-y-2 rounded-2xl border border-amber-200 bg-amber-50 p-3.5 dark:border-amber-800 dark:bg-amber-950/30">
      <p className="flex items-center gap-1.5 text-xs font-bold text-amber-800 dark:text-amber-300"><Repeat className="h-4 w-4" />নিয়মিত লেনদেনের রিমাইন্ডার ({due.length})</p>
      {due.map((r) => (
        <div key={r.id} className="flex items-center justify-between gap-2 rounded-xl bg-white p-2.5 text-xs dark:bg-gray-900">
          <div className="min-w-0"><p className="truncate font-semibold">{r.description}</p><p className="text-gray-500">{fmtDate(r.nextDueDate)} • {money(r.amount)}</p></div>
          <div className="flex shrink-0 gap-1.5">
            <button type="button" disabled={busy === r.id} onClick={() => run(r, onSkip, 'এড়িয়ে যাওয়া হয়েছে')} className="btn btn-ghost !px-2.5 !py-1.5 text-xs" aria-label="এড়িয়ে যান"><SkipForward className="h-3.5 w-3.5" /></button>
            <button type="button" disabled={busy === r.id} onClick={() => run(r, onConfirm, 'লেনদেন যুক্ত হয়েছে')} className="btn btn-primary !px-3 !py-1.5 text-xs"><Check className="h-3.5 w-3.5" />যুক্ত করুন</button>
          </div>
        </div>
      ))}
    </div>
  )
}

export function GroupOverview({ groups, ledgers, uid }) {
  const money = useMoney()
  if (!groups.length) return null
  return (
    <div className="grid gap-2.5 sm:grid-cols-2">
      {groups.map((g) => {
        const l = ledgers[g.id]?.ledger
        const m = l?.members?.[uid]
        return (
          <Link key={g.id} to={`/groups/${g.id}`} className="card p-3.5 transition hover:shadow-md">
            <div className="flex items-center justify-between"><p className="truncate text-sm font-bold">{g.name}</p><Badge tone={g.status === 'archived' ? 'gray' : 'green'}>{g.status === 'archived' ? 'আর্কাইভ' : 'সক্রিয়'}</Badge></div>
            <div className="mt-2 grid grid-cols-3 gap-1 text-center text-[11px]">
              <div><p className="text-gray-500">ফান্ড</p><p className="font-bold text-brand-600">{money(l?.pool || 0)}</p></div>
              <div><p className="text-gray-500">আমার জমা</p><p className="font-bold">{money(m?.deposited || 0)}</p></div>
              <div><p className="text-gray-500">{(m?.net || 0) >= 0 ? 'পাবো' : 'দেবো'}</p><p className={`font-bold ${(m?.net || 0) >= 0 ? 'text-brand-600' : 'text-rose-600'}`}>{money(Math.abs(m?.net || 0))}</p></div>
            </div>
          </Link>
        )
      })}
    </div>
  )
}
