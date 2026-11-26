import { useState, useEffect, useCallback } from 'react';
import { AlertTriangle, PiggyBank, Repeat, Check } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from '../../constants/categories';
import {
  saveCategoryBudget, fetchUserBudgets, createSavingsGoal, depositToSavingsGoal, fetchSavingsGoals,
  fetchDueRecurringEntries, confirmRecurringExecution, createRecurringRule, fetchRecurringRules, toggleRecurringRule,
} from '../../services/planning/planningService';
import { formatCurrency, formatDateBn, localDate, localMonth } from '../../utils/formatters';

const FREQ = { daily: 'প্রতিদিন', weekly: 'প্রতি সপ্তাহে', monthly: 'প্রতি মাসে', yearly: 'প্রতি বছর' };

export default function PlanningHub({ transactions = [], onDataChanged }) {
  const { user } = useAuth();
  const currentMonth = localMonth();

  const [budgets, setBudgets] = useState([]);
  const [goals, setGoals] = useState([]);
  const [dueRecurring, setDueRecurring] = useState([]);
  const [rules, setRules] = useState([]);
  const [error, setError] = useState('');

  const [budgetCat, setBudgetCat] = useState(EXPENSE_CATEGORIES[1].id);
  const [budgetLimit, setBudgetLimit] = useState('');
  const [goalName, setGoalName] = useState('');
  const [goalTarget, setGoalTarget] = useState('');
  const [recForm, setRecForm] = useState({
    type: 'expense', category: EXPENSE_CATEGORIES.find((c) => c.id === 'house_rent').id,
    amount: '', description: '', frequency: 'monthly', nextDueDate: localDate(),
  });

  const load = useCallback(async () => {
    if (!user) return;
    try {
      const [b, g, due, all] = await Promise.all([
        fetchUserBudgets(user.uid, currentMonth),
        fetchSavingsGoals(user.uid),
        fetchDueRecurringEntries(user.uid),
        fetchRecurringRules(user.uid),
      ]);
      setBudgets(b);
      setGoals(g);
      setDueRecurring(due);
      setRules(all);
    } catch (e) {
      console.error(e);
      setError('পরিকল্পনার তথ্য লোড করা যায়নি।');
    }
  }, [user, currentMonth]);

  useEffect(() => {
    load();
  }, [load]);

  const run = async (fn) => {
    setError('');
    try {
      await fn();
      await load();
      onDataChanged?.();
    } catch (e) {
      setError(e.message || 'কাজটি সম্পন্ন হয়নি।');
    }
  };

  const handleAddBudget = (e) => {
    e.preventDefault();
    const catObj = EXPENSE_CATEGORIES.find((c) => c.id === budgetCat);
    run(async () => {
      await saveCategoryBudget(user.uid, {
        category: budgetCat, categoryName: catObj?.name || budgetCat, limitAmount: budgetLimit, month: currentMonth,
      });
      setBudgetLimit('');
    });
  };

  const handleAddGoal = (e) => {
    e.preventDefault();
    run(async () => {
      await createSavingsGoal(user.uid, { goalName, targetAmount: goalTarget });
      setGoalName('');
      setGoalTarget('');
    });
  };

  const handleAddRule = (e) => {
    e.preventDefault();
    const list = recForm.type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    const cat = list.find((c) => c.id === recForm.category);
    run(async () => {
      await createRecurringRule(user.uid, { ...recForm, categoryName: cat?.name || recForm.category });
      setRecForm((p) => ({ ...p, amount: '', description: '' }));
    });
  };

  const recCategories = recForm.type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  return (
    <div className="space-y-5">
      {error && <p className="text-xs text-red-500 bg-red-50 dark:bg-red-900/20 p-2.5 rounded-xl">{error}</p>}

      {/* Due নিয়মিত লেনদেন */}
      {dueRecurring.length > 0 && (
        <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-2xl p-4 space-y-2.5">
          <p className="text-xs font-bold text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
            <Repeat className="w-4 h-4" /> নিয়মিত লেনদেনের রিমাইন্ডার ({dueRecurring.length})
          </p>
          {dueRecurring.map((item) => (
            <div key={item.recurringId} className="flex items-center justify-between bg-white dark:bg-gray-900 p-2.5 rounded-xl text-xs">
              <div>
                <p className="font-semibold">{item.description}</p>
                <p className="text-gray-500">
                  তারিখ: {formatDateBn(item.nextDueDate)} • {item.type === 'income' ? '+' : '-'} {formatCurrency(item.amount)}
                </p>
              </div>
              <button
                onClick={() => run(() => confirmRecurringExecution(user.uid, item))}
                className="px-3 py-1.5 bg-brand-600 text-white rounded-lg font-medium flex items-center gap-1"
              >
                <Check className="w-3.5 h-3.5" /> যুক্ত করুন
              </button>
            </div>
          ))}
        </div>
      )}

      {/* মাসিক বাজেট */}
      <div className="card p-4 space-y-3">
        <h3 className="text-sm font-bold">মাসিক ক্যাটাগরি বাজেট ({currentMonth})</h3>
        <form onSubmit={handleAddBudget} className="flex gap-2">
          <select value={budgetCat} onChange={(e) => setBudgetCat(e.target.value)} className="input flex-1 !py-2 text-xs">
            {EXPENSE_CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          <input
            type="number" required min="1" step="any" value={budgetLimit}
            onChange={(e) => setBudgetLimit(e.target.value)} placeholder="সীমা (৳)" className="input w-28 !py-2 text-xs"
          />
          <button type="submit" className="btn-primary shrink-0">সেট</button>
        </form>

        {budgets.length === 0 && <p className="text-xs text-gray-400">এই মাসের জন্য কোনো বাজেট নেই।</p>}
        <div className="space-y-3 pt-1">
          {budgets.map((b) => {
            const spent = transactions
              .filter((t) => t.type === 'expense' && t.category === b.category && t.date?.startsWith(currentMonth))
              .reduce((s, t) => s + (Number(t.amount) || 0), 0);
            const rawPct = (spent / b.limitAmount) * 100;
            const pct = Math.min(100, Math.round(rawPct));
            const isExceeded = rawPct >= 100;
            const isWarning = !isExceeded && rawPct >= 80;
            return (
              <div key={b.budgetId} className="space-y-1 text-xs">
                <div className="flex justify-between font-medium">
                  <span>{b.categoryName}</span>
                  <span>{formatCurrency(spent)} / {formatCurrency(b.limitAmount)} ({Math.round(rawPct)}%)</span>
                </div>
                <div className="w-full h-2 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
                  <div
                    style={{ width: `${pct}%` }}
                    className={`h-full rounded-full ${isExceeded ? 'bg-rose-600' : isWarning ? 'bg-amber-500' : 'bg-brand-600'}`}
                  />
                </div>
                {(isWarning || isExceeded) && (
                  <p className={`text-[11px] flex items-center gap-1 ${isExceeded ? 'text-rose-600' : 'text-amber-600'}`}>
                    <AlertTriangle className="w-3.5 h-3.5" />
                    {isExceeded ? 'বাজেট সীমা অতিক্রম করেছে!' : 'সতর্কতা: ৮০% বাজেট ব্যবহৃত হয়েছে।'}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* সঞ্চয় লক্ষ্য */}
      <div className="card p-4 space-y-3">
        <h3 className="text-sm font-bold flex items-center gap-1.5">
          <PiggyBank className="w-4 h-4 text-brand-600" /> সঞ্চয়ের লক্ষ্য (Savings Goals)
        </h3>
        <form onSubmit={handleAddGoal} className="flex gap-2">
          <input
            required value={goalName} onChange={(e) => setGoalName(e.target.value)}
            placeholder="লক্ষ্যের নাম (যেমন: জরুরি তহবিল)" className="input flex-1 !py-2 text-xs"
          />
          <input
            type="number" required min="1" step="any" value={goalTarget}
            onChange={(e) => setGoalTarget(e.target.value)} placeholder="লক্ষ্য (৳)" className="input w-28 !py-2 text-xs"
          />
          <button type="submit" className="btn-primary shrink-0">তৈরি</button>
        </form>
        <p className="text-[11px] text-gray-400">সঞ্চয়ে জমা দিলে টাকা ব্যালেন্স থেকে কমে সঞ্চয়ে যোগ হয়; এটি আয় হিসেবে গণ্য হয় না।</p>

        <div className="space-y-2.5">
          {goals.map((g) => {
            const pct = Math.min(100, Math.round((g.currentSavings / g.targetAmount) * 100));
            return (
              <div key={g.goalId} className="p-3 bg-gray-50 dark:bg-gray-800/60 rounded-xl space-y-2 text-xs">
                <div className="flex justify-between items-center">
                  <span className="font-bold">
                    {g.goalName} {g.status === 'completed' && '✅'}
                  </span>
                  <button
                    onClick={() => {
                      const amt = window.prompt('কত টাকা সঞ্চয়ে জমা করবেন?');
                      if (amt) run(() => depositToSavingsGoal(user.uid, g.goalId, amt));
                    }}
                    className="px-2.5 py-1 bg-brand-600 text-white rounded-lg text-[11px]"
                  >
                    + জমা দিন
                  </button>
                </div>
                <div className="w-full h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                  <div style={{ width: `${pct}%` }} className="h-full bg-brand-600 rounded-full" />
                </div>
                <div className="flex justify-between text-[11px] text-gray-500">
                  <span>জমা: {formatCurrency(g.currentSavings)}</span>
                  <span>লক্ষ্য: {formatCurrency(g.targetAmount)} ({pct}%)</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* নিয়মিত লেনদেন */}
      <div className="card p-4 space-y-3">
        <h3 className="text-sm font-bold flex items-center gap-1.5">
          <Repeat className="w-4 h-4 text-brand-600" /> নিয়মিত লেনদেন (Recurring)
        </h3>
        <form onSubmit={handleAddRule} className="grid grid-cols-2 gap-2">
          <select
            value={recForm.type}
            onChange={(e) => {
              const type = e.target.value;
              const list = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
              setRecForm({ ...recForm, type, category: list[0].id });
            }}
            className="input !py-2 text-xs"
          >
            <option value="expense">ব্যয়</option>
            <option value="income">আয়</option>
          </select>
          <select value={recForm.category} onChange={(e) => setRecForm({ ...recForm, category: e.target.value })} className="input !py-2 text-xs">
            {recCategories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          <input
            type="number" required min="1" step="any" value={recForm.amount}
            onChange={(e) => setRecForm({ ...recForm, amount: e.target.value })} placeholder="পরিমাণ (৳)" className="input !py-2 text-xs"
          />
          <select value={recForm.frequency} onChange={(e) => setRecForm({ ...recForm, frequency: e.target.value })} className="input !py-2 text-xs">
            {Object.entries(FREQ).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
          <input
            value={recForm.description} onChange={(e) => setRecForm({ ...recForm, description: e.target.value })}
            placeholder="বিবরণ (যেমন: বাসাভাড়া)" className="input !py-2 text-xs"
          />
          <input
            type="date" required value={recForm.nextDueDate}
            onChange={(e) => setRecForm({ ...recForm, nextDueDate: e.target.value })} className="input !py-2 text-xs"
          />
          <button type="submit" className="btn-primary col-span-2">নিয়ম যুক্ত করুন</button>
        </form>

        <div className="space-y-2">
          {rules.map((r) => (
            <div key={r.recurringId} className="flex items-center justify-between p-2.5 bg-gray-50 dark:bg-gray-800/60 rounded-xl text-xs">
              <div className={r.active ? '' : 'opacity-50'}>
                <p className="font-semibold">{r.description}</p>
                <p className="text-gray-500">
                  {FREQ[r.frequency]} • পরবর্তী: {formatDateBn(r.nextDueDate)} • {r.type === 'income' ? '+' : '-'} {formatCurrency(r.amount)}
                </p>
              </div>
              <button
                onClick={() => run(() => toggleRecurringRule(r.recurringId, !r.active))}
                className="btn-outline !py-1.5 !px-2.5 shrink-0"
              >
                {r.active ? 'বন্ধ করুন' : 'চালু করুন'}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
