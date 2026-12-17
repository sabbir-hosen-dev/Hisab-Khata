import { useId, useMemo } from 'react'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, ComposedChart, Legend, Line, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useApp } from '../../contexts/AppContext'
import { ACCENTS, customPalette } from '../../constants/defaultSettings'
import { useMoney } from '../../hooks/useMoney'
import { digits, fmtDate, parseDate, toDateStr, addDays } from '../../utils/dates'

export const PALETTE = ['#10b981', '#f43f5e', '#f59e0b', '#6366f1', '#0ea5e9', '#a855f7', '#14b8a6', '#ef4444', '#84cc16', '#ec4899']
const rgb = (s) => `rgb(${String(s).split(' ').join(',')})`
export function useChartStyle() {
  const { settings, resolvedTheme } = useApp()
  const a = settings.appearance
  const pal = a.accent === 'custom' ? customPalette(a.customAccent) : ACCENTS[a.accent] || ACCENTS.green
  const dark = resolvedTheme === 'dark'
  return {
    brand: rgb(pal[600]),
    animate: a.animations && !a.reducedMotion,
    grid: dark ? '#374151' : '#e5e7eb',
    text: dark ? '#9ca3af' : '#6b7280',
    tooltip: dark
      ? { backgroundColor: '#111827', borderColor: '#374151', color: '#f9fafb', borderRadius: 12, fontSize: 12 }
      : { backgroundColor: '#ffffff', borderColor: '#e5e7eb', color: '#111827', borderRadius: 12, fontSize: 12 },
  }
}
const compact = (n) => new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(n)
const labelOf = (key) => (/^\d{4}-\d{2}-\d{2}$/.test(key) ? fmtDate(key).slice(0, 5) : key)
const Nothing = ({ text = 'এই সময়ে কোনো তথ্য নেই।' }) => <p className="py-10 text-center text-xs text-gray-400">{text}</p>

export function TrendChart({ series, prev = [] }) {
  const money = useMoney()
  const st = useChartStyle()
  const uid = useId()
  const gInc = `gInc-${uid}`
  const gExp = `gExp-${uid}`
  const data = useMemo(() => series.map((p, i) => ({ ...p, label: labelOf(p.key), prevExpense: prev[i]?.expense })), [series, prev])
  if (!data.length) return <Nothing />
  return (
    <div className="h-56 w-full" style={{ direction: 'ltr' }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ left: -12, right: 6, top: 6 }}>
          <defs>
            <linearGradient id={gInc} x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor={st.brand} stopOpacity={0.35} /><stop offset="95%" stopColor={st.brand} stopOpacity={0} /></linearGradient>
            <linearGradient id={gExp} x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#f43f5e" stopOpacity={0.3} /><stop offset="95%" stopColor="#f43f5e" stopOpacity={0} /></linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke={st.grid} vertical={false} />
          <XAxis dataKey="label" tick={{ fontSize: 10, fill: st.text }} axisLine={false} tickLine={false} minTickGap={16} />
          <YAxis tick={{ fontSize: 10, fill: st.text }} axisLine={false} tickLine={false} tickFormatter={compact} width={44} />
          <Tooltip contentStyle={st.tooltip} formatter={(v, n) => [money(v), n === 'income' ? 'আয়' : n === 'expense' ? 'ব্যয়' : 'আগের সময়ের ব্যয়']} />
          <Area type="monotone" dataKey="income" stroke={st.brand} strokeWidth={2} fill={`url(#${gInc})`} isAnimationActive={st.animate} />
          <Area type="monotone" dataKey="expense" stroke="#f43f5e" strokeWidth={2} fill={`url(#${gExp})`} isAnimationActive={st.animate} />
          {prev.length > 0 && <Area type="monotone" dataKey="prevExpense" stroke="#9ca3af" strokeDasharray="4 4" strokeWidth={1.5} fill="none" isAnimationActive={st.animate} />}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}

export function Donut({ data, total, onSlice, centerLabel = 'মোট' }) {
  const money = useMoney()
  const st = useChartStyle()
  if (!data.length) return <Nothing />
  const top = data.slice(0, 8)
  return (
    <div>
      <div className="relative h-52 w-full" style={{ direction: 'ltr' }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={top} dataKey="value" nameKey="name" innerRadius={58} outerRadius={84} paddingAngle={2} isAnimationActive={st.animate} onClick={(d) => onSlice?.(d)} cursor={onSlice ? 'pointer' : 'default'}>
              {top.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
            </Pie>
            <Tooltip contentStyle={st.tooltip} formatter={(v) => money(v)} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center"><span className="text-[10px] text-gray-500">{centerLabel}</span><span className="text-sm font-bold">{money(total)}</span></div>
      </div>
      <div className="mt-2 space-y-1">
        {top.slice(0, 6).map((d, i) => (
          <button key={d.name} type="button" onClick={() => onSlice?.(d)} className="flex w-full items-center justify-between gap-2 rounded-lg px-1 py-1 text-xs hover:bg-gray-50 dark:hover:bg-gray-800/40">
            <span className="flex min-w-0 items-center gap-2"><span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: PALETTE[i % PALETTE.length] }} /><span className="truncate">{d.name}</span></span>
            <span className="shrink-0 font-semibold">{money(d.value)} <span className="font-normal text-gray-400">({digits(total ? Math.round((d.value / total) * 100) : 0)}%)</span></span>
          </button>
        ))}
      </div>
    </div>
  )
}

export function CashflowChart({ data }) {
  const money = useMoney()
  const st = useChartStyle()
  const d = data.map((p) => ({ ...p, label: p.key.slice(2) }))
  if (!d.length) return <Nothing text="তথ্য নেই।" />
  return (
    <div className="h-52 w-full" style={{ direction: 'ltr' }}>
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={d} margin={{ left: -12, right: 6 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={st.grid} vertical={false} />
          <XAxis dataKey="label" tick={{ fontSize: 10, fill: st.text }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fontSize: 10, fill: st.text }} axisLine={false} tickLine={false} tickFormatter={compact} width={44} />
          <Tooltip contentStyle={st.tooltip} formatter={(v, n) => [money(v), n === 'income' ? 'আয়' : n === 'expense' ? 'ব্যয়' : 'নিট']} />
          <Legend formatter={(n) => (n === 'income' ? 'আয়' : n === 'expense' ? 'ব্যয়' : 'নিট')} wrapperStyle={{ fontSize: 11 }} />
          <Bar dataKey="income" fill={st.brand} radius={[4, 4, 0, 0]} isAnimationActive={st.animate} />
          <Bar dataKey="expense" fill="#f43f5e" radius={[4, 4, 0, 0]} isAnimationActive={st.animate} />
          <Line type="monotone" dataKey="net" stroke="#6366f1" strokeWidth={2} dot={false} isAnimationActive={st.animate} />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  )
}

export function Ring({ pct, size = 76, label, sub }) {
  const p = Math.max(0, Math.min(100, pct))
  const r = 30
  const c = 2 * Math.PI * r
  const color = pct >= 100 ? '#e11d48' : pct >= 80 ? '#f59e0b' : '#10b981'
  return (
    <div className="flex flex-col items-center text-center">
      <svg width={size} height={size} viewBox="0 0 80 80" role="img" aria-label={`${label} ${pct}%`}>
        <circle cx="40" cy="40" r={r} fill="none" stroke="currentColor" strokeOpacity="0.12" strokeWidth="8" />
        <circle cx="40" cy="40" r={r} fill="none" stroke={color} strokeWidth="8" strokeLinecap="round" strokeDasharray={`${(p / 100) * c} ${c}`} transform="rotate(-90 40 40)" />
        <text x="40" y="45" textAnchor="middle" fontSize="15" fontWeight="700" fill="currentColor">{digits(`${pct}%`)}</text>
      </svg>
      <p className="mt-1 max-w-[88px] truncate text-[11px] font-semibold">{label}</p>
      {sub && <p className="max-w-[96px] truncate text-[10px] text-gray-500">{sub}</p>}
    </div>
  )
}

// Calendar heat-map: one cell per day, darker = more spending. Tap a day to see its transactions.
export function Heatmap({ data, from, to, onDay }) {
  const st = useChartStyle()
  const { settings } = useApp()
  const firstDay = settings.region.firstDayOfWeek ?? 6
  const cells = useMemo(() => {
    const map = Object.fromEntries(data.map((d) => [d.date, d]))
    const end = to || toDateStr(new Date())
    let start = from || data.map((d) => d.date).sort()[0] || end
    if ((parseDate(end) - parseDate(start)) / 86400000 > 120) start = addDays(end, -119)
    const out = []
    for (let d = start; d <= end; d = addDays(d, 1)) out.push({ date: d, ...(map[d] || { count: 0, amount: 0 }) })
    return out
  }, [data, from, to])
  const max = Math.max(1, ...cells.map((c) => c.amount))
  const lead = cells.length ? (parseDate(cells[0].date).getDay() - firstDay + 7) % 7 : 0
  if (!cells.length) return null
  return (
    <div>
      <div className="grid grid-flow-col grid-rows-7 gap-1 overflow-x-auto pb-1" style={{ direction: 'ltr' }}>
        {Array.from({ length: lead }, (_, i) => <span key={`l${i}`} className="h-5 w-5" />)}
        {cells.map((c) => (
          <button key={c.date} type="button" onClick={() => onDay?.(c.date)} title={`${fmtDate(c.date)}: ${c.count}টি`} aria-label={`${fmtDate(c.date)} ${c.count} লেনদেন`} className="h-5 w-5 rounded-[5px] border border-gray-100 dark:border-gray-800" style={{ background: c.amount ? st.brand : 'transparent', opacity: c.amount ? 0.2 + 0.8 * (c.amount / max) : 1 }} />
        ))}
      </div>
      <p className="mt-1 text-[10px] text-gray-400">যত গাঢ়, তত বেশি লেনদেনের পরিমাণ • দিনে ট্যাপ করুন</p>
    </div>
  )
}

export function SimpleBars({ data, keys }) {
  const money = useMoney()
  const st = useChartStyle()
  if (!data.length) return <Nothing text="তথ্য নেই।" />
  return (
    <div className="h-48 w-full" style={{ direction: 'ltr' }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ left: -12, right: 6 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={st.grid} vertical={false} />
          <XAxis dataKey="name" tick={{ fontSize: 10, fill: st.text }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fontSize: 10, fill: st.text }} axisLine={false} tickLine={false} tickFormatter={compact} width={44} />
          <Tooltip contentStyle={st.tooltip} formatter={(v, n) => [money(v), keys.find((k) => k.key === n)?.label || n]} />
          <Legend formatter={(n) => keys.find((k) => k.key === n)?.label || n} wrapperStyle={{ fontSize: 11 }} />
          {keys.map((k, i) => <Bar key={k.key} dataKey={k.key} name={k.key} fill={k.color || PALETTE[i]} radius={[4, 4, 0, 0]} isAnimationActive={st.animate} />)}
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
