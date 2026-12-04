import { Bar, BarChart, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Legend } from 'recharts'
import { useMoney } from '../../hooks/useMoney'

const COLORS = ['#10b981', '#f43f5e', '#f59e0b', '#6366f1', '#0ea5e9', '#a855f7', '#14b8a6', '#ef4444', '#84cc16', '#ec4899']
export function IncomeExpenseChart({ series }) {
  const money = useMoney()
  if (!series.length) return null
  return (
    <div className="card p-4">
      <h3 className="mb-3 text-sm font-bold">আয় বনাম ব্যয়</h3>
      <div className="h-52 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={series}>
            <XAxis dataKey="key" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 10 }} axisLine={false} tickLine={false} width={44} />
            <Tooltip formatter={(v) => money(v)} />
            <Bar dataKey="আয়" fill="#10b981" radius={[4, 4, 0, 0]} />
            <Bar dataKey="ব্যয়" fill="#f43f5e" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
export function CategoryPie({ data, title = 'ক্যাটাগরি অনুযায়ী খরচ' }) {
  const money = useMoney()
  if (!data.length) return null
  const top = data.slice(0, 8)
  return (
    <div className="card p-4">
      <h3 className="mb-3 text-sm font-bold">{title}</h3>
      <div className="h-56 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={top} dataKey="value" nameKey="name" innerRadius={42} outerRadius={75} paddingAngle={2}>{top.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}</Pie>
            <Tooltip formatter={(v) => money(v)} />
            <Legend wrapperStyle={{ fontSize: 11 }} />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
