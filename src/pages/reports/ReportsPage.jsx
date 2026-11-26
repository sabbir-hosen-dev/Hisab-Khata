import { useState, useMemo } from 'react';
import { Download, Printer } from 'lucide-react';
import { usePersonalFinance } from '../../hooks/usePersonalFinance';
import { formatCurrency, formatDateBn, localDate } from '../../utils/formatters';

const csvCell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;

export default function ReportsPage() {
  const { transactions, loading } = usePersonalFinance();
  const [period, setPeriod] = useState('month'); // today | month | custom | all
  const today = localDate();
  const monthStart = `${today.slice(0, 7)}-01`;
  const [from, setFrom] = useState(monthStart);
  const [to, setTo] = useState(today);

  const filtered = useMemo(
    () =>
      transactions.filter((tx) => {
        if (period === 'today') return tx.date === today;
        if (period === 'month') return tx.date?.startsWith(today.slice(0, 7));
        if (period === 'custom') return tx.date >= from && tx.date <= to;
        return true;
      }),
    [transactions, period, today, from, to]
  );

  const summary = useMemo(
    () =>
      filtered.reduce(
        (acc, tx) => {
          const amt = Number(tx.amount) || 0;
          if (tx.type === 'income') acc.income += amt;
          else acc.expense += amt;
          return acc;
        },
        { income: 0, expense: 0 }
      ),
    [filtered]
  );

  // ক্যাটাগরি-ভিত্তিক ব্যয় সারসংক্ষেপ
  const byCategory = useMemo(() => {
    const map = {};
    filtered
      .filter((t) => t.type === 'expense')
      .forEach((t) => {
        map[t.categoryName] = (map[t.categoryName] || 0) + (Number(t.amount) || 0);
      });
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [filtered]);

  const exportCSV = () => {
    const header = ['Transaction ID', 'Date', 'Time', 'Type', 'Category', 'Description', 'Amount', 'Payment Method', 'Note'];
    const rows = filtered.map((t) =>
      [t.transactionId, t.date, t.time, t.type, t.categoryName, t.description, t.amount, t.paymentMethod, t.note].map(csvCell).join(',')
    );
    const csv = '\uFEFF' + [header.map(csvCell).join(','), ...rows].join('\n'); // BOM: Excel-এ বাংলা ঠিকভাবে দেখাতে
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Hisab_Khata_Report_${today}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const PERIODS = [
    { id: 'today', label: 'আজকের রিপোর্ট' },
    { id: 'month', label: 'চলতি মাস' },
    { id: 'custom', label: 'তারিখ বেছে নিন' },
    { id: 'all', label: 'সর্বমোট' },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold">স্মার্ট আর্থিক রিপোর্ট</h2>
          <p className="text-xs text-gray-500">আয়-ব্যয়ের সারসংক্ষেপ ও এক্সপোর্ট</p>
        </div>
        <div className="flex gap-2 print:hidden">
          <button onClick={exportCSV} className="btn-primary">
            <Download className="w-3.5 h-3.5" /> CSV / Excel
          </button>
          <button onClick={() => window.print()} className="btn-outline">
            <Printer className="w-3.5 h-3.5" /> প্রিন্ট
          </button>
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto print:hidden">
        {PERIODS.map((p) => (
          <button
            key={p.id}
            onClick={() => setPeriod(p.id)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium shrink-0 ${
              period === p.id
                ? 'bg-brand-600 text-white'
                : 'bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {period === 'custom' && (
        <div className="grid grid-cols-2 gap-3 print:hidden">
          <div>
            <label className="label">শুরুর তারিখ</label>
            <input type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} className="input" />
          </div>
          <div>
            <label className="label">শেষের তারিখ</label>
            <input type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} className="input" />
          </div>
        </div>
      )}

      <div className="grid grid-cols-3 gap-2.5 text-center">
        <div className="card p-3.5">
          <p className="text-[11px] text-gray-500">মোট আয়</p>
          <p className="text-sm font-bold text-brand-600 mt-1">{formatCurrency(summary.income)}</p>
        </div>
        <div className="card p-3.5">
          <p className="text-[11px] text-gray-500">মোট ব্যয়</p>
          <p className="text-sm font-bold text-rose-600 mt-1">{formatCurrency(summary.expense)}</p>
        </div>
        <div className="card p-3.5">
          <p className="text-[11px] text-gray-500">নিট উদ্বৃত্ত</p>
          <p className="text-sm font-bold mt-1">{formatCurrency(summary.income - summary.expense)}</p>
        </div>
      </div>

      {byCategory.length > 0 && (
        <div className="card p-4 space-y-2.5">
          <h3 className="text-xs font-bold text-gray-500">ক্যাটাগরি অনুযায়ী ব্যয়</h3>
          {byCategory.map(([name, amt]) => {
            const pct = summary.expense ? Math.round((amt / summary.expense) * 100) : 0;
            return (
              <div key={name} className="text-xs space-y-1">
                <div className="flex justify-between">
                  <span>{name}</span>
                  <span className="font-semibold">{formatCurrency(amt)} ({pct}%)</span>
                </div>
                <div className="w-full h-1.5 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
                  <div style={{ width: `${pct}%` }} className="h-full bg-rose-500 rounded-full" />
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="card overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-gray-50 dark:bg-gray-800 text-gray-500">
            <tr>
              <th className="p-3">তারিখ</th>
              <th className="p-3">ক্যাটাগরি</th>
              <th className="p-3">বিবরণ</th>
              <th className="p-3 text-right">পরিমাণ</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
            {loading ? (
              <tr><td colSpan={4} className="p-6 text-center text-gray-400">লোড হচ্ছে...</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={4} className="p-6 text-center text-gray-400">এই সময়ে কোনো লেনদেন নেই।</td></tr>
            ) : (
              filtered.map((tx) => (
                <tr key={tx.transactionId}>
                  <td className="p-3 whitespace-nowrap">{formatDateBn(tx.date)}</td>
                  <td className="p-3">{tx.categoryName}</td>
                  <td className="p-3">{tx.description}</td>
                  <td className={`p-3 text-right font-bold whitespace-nowrap ${tx.type === 'income' ? 'text-brand-600' : 'text-rose-600'}`}>
                    {tx.type === 'income' ? '+' : '-'} {formatCurrency(tx.amount)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
