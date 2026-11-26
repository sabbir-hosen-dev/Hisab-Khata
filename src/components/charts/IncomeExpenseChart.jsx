import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from 'recharts';

export default function IncomeExpenseChart({ transactions = [] }) {
  // শেষ ৭টি সক্রিয় তারিখ (পুরনো → নতুন)
  const grouped = transactions.reduce((acc, tx) => {
    const key = tx.date || 'N/A';
    if (!acc[key]) acc[key] = { fullDate: key, date: key.slice(5), আয়: 0, ব্যয়: 0 };
    if (tx.type === 'income') acc[key].আয় += Number(tx.amount) || 0;
    else acc[key].ব্যয় += Number(tx.amount) || 0;
    return acc;
  }, {});

  const data = Object.values(grouped)
    .sort((a, b) => a.fullDate.localeCompare(b.fullDate))
    .slice(-7);

  if (data.length === 0) return null;

  return (
    <div className="card p-4">
      <h3 className="text-sm font-bold mb-3">সাম্প্রতিক আয় বনাম ব্যয়</h3>
      <div className="h-48 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data}>
            <XAxis dataKey="date" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 11 }} axisLine={false} tickLine={false} width={45} />
            <Tooltip />
            <Bar dataKey="আয়" fill="#10b981" radius={[4, 4, 0, 0]} />
            <Bar dataKey="ব্যয়" fill="#f43f5e" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
