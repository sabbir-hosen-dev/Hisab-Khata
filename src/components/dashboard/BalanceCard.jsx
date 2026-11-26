import { Eye, EyeOff, ArrowUpRight, ArrowDownLeft, PiggyBank } from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';
import { formatCurrency } from '../../utils/formatters';

export default function BalanceCard({ profile, receivableTotal = 0, payableTotal = 0 }) {
  const { hideBalance, toggleHideBalance } = useTheme();
  const currency = profile?.preferredCurrency || 'BDT';
  const fmt = (v) => formatCurrency(v, currency, hideBalance);

  return (
    <div className="bg-brand-600 dark:bg-brand-900 text-white rounded-2xl p-5 shadow-sm space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs text-brand-100">বর্তমান ব্যক্তিগত ব্যালেন্স</p>
          <h2 className="text-2xl sm:text-3xl font-bold mt-0.5 tracking-tight">{fmt(profile?.currentBalance || 0)}</h2>
        </div>
        <button
          onClick={toggleHideBalance}
          className="p-2.5 rounded-xl bg-white/15 hover:bg-white/25 transition"
          aria-label="ব্যালেন্স দেখান/লুকান"
        >
          {hideBalance ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 pt-2 border-t border-white/15">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-white/15">
            <ArrowDownLeft className="w-4 h-4 text-emerald-200" />
          </div>
          <div>
            <p className="text-[11px] text-brand-100">মোট আয়</p>
            <p className="text-sm font-semibold">{fmt(profile?.totalIncome || 0)}</p>
          </div>
        </div>
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-white/15">
            <ArrowUpRight className="w-4 h-4 text-rose-200" />
          </div>
          <div>
            <p className="text-[11px] text-brand-100">মোট ব্যয়</p>
            <p className="text-sm font-semibold">{fmt(profile?.totalExpense || 0)}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/15 text-xs">
        <div className="bg-black/15 rounded-xl p-2">
          <div className="flex items-center gap-1 text-brand-100 text-[11px]">
            <PiggyBank className="w-3.5 h-3.5" />
            <span>সঞ্চয়</span>
          </div>
          <p className="font-semibold mt-0.5 truncate">{fmt(profile?.totalSavings || 0)}</p>
        </div>
        <div className="bg-black/15 rounded-xl p-2">
          <p className="text-brand-100 text-[11px]">আমি পাবো</p>
          <p className="font-semibold mt-0.5 truncate">{fmt(receivableTotal)}</p>
        </div>
        <div className="bg-black/15 rounded-xl p-2">
          <p className="text-brand-100 text-[11px]">দিতে হবে</p>
          <p className="font-semibold mt-0.5 truncate">{fmt(payableTotal)}</p>
        </div>
      </div>
    </div>
  );
}
