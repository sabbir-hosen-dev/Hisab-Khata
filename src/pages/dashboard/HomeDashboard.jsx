import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { PlusCircle, MinusCircle, Users, HandCoins, ArrowRight } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { usePersonalFinance } from '../../hooks/usePersonalFinance';
import BalanceCard from '../../components/dashboard/BalanceCard';
import IncomeExpenseChart from '../../components/charts/IncomeExpenseChart';
import TransactionFormModal from '../../components/forms/TransactionFormModal';
import TransactionDetailsModal from '../../components/modals/TransactionDetailsModal';
import { softDeletePersonalTransaction } from '../../services/transactions/personalTransactionService';
import { fetchUserDebts } from '../../services/transactions/debtService';
import { formatCurrency, formatDateBn } from '../../utils/formatters';

const actionCls = 'card flex flex-col items-center justify-center gap-1.5 p-3 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition';

export default function HomeDashboard() {
  const { user, userProfile } = useAuth();
  const { transactions, loading, reloadAll } = usePersonalFinance();
  const [modalOpen, setModalOpen] = useState(false);
  const [modalType, setModalType] = useState('expense');
  const [selectedTx, setSelectedTx] = useState(null);
  const [totals, setTotals] = useState({ receivable: 0, payable: 0 });

  useEffect(() => {
    if (!user) return;
    fetchUserDebts(user.uid)
      .then((list) => {
        const sum = (type) =>
          list.filter((d) => d.type === type && d.status !== 'settled').reduce((s, d) => s + (Number(d.remainingAmount) || 0), 0);
        setTotals({ receivable: sum('receivable'), payable: sum('payable') });
      })
      .catch(() => {});
  }, [user]);

  const openQuickForm = (type) => {
    setModalType(type);
    setModalOpen(true);
  };

  return (
    <div className="space-y-5">
      <BalanceCard profile={userProfile} receivableTotal={totals.receivable} payableTotal={totals.payable} />

      <div className="grid grid-cols-4 gap-2.5">
        <button onClick={() => openQuickForm('income')} className={actionCls}>
          <PlusCircle className="w-5 h-5 text-brand-600" />
          <span className="text-[11px] font-semibold">আয় যোগ</span>
        </button>
        <button onClick={() => openQuickForm('expense')} className={actionCls}>
          <MinusCircle className="w-5 h-5 text-rose-600" />
          <span className="text-[11px] font-semibold">খরচ যোগ</span>
        </button>
        <Link to="/groups" className={actionCls}>
          <Users className="w-5 h-5 text-indigo-600" />
          <span className="text-[11px] font-semibold">গ্রুপ হিসাব</span>
        </Link>
        <Link to="/personal?tab=debts" className={actionCls}>
          <HandCoins className="w-5 h-5 text-amber-600" />
          <span className="text-[11px] font-semibold">ধার-দেনা</span>
        </Link>
      </div>

      <IncomeExpenseChart transactions={transactions} />

      <div className="card p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold">সাম্প্রতিক ব্যক্তিগত লেনদেন</h3>
          <Link to="/personal" className="text-xs text-brand-600 font-medium flex items-center gap-1">
            <span>সব দেখুন</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {loading ? (
          <div className="space-y-2.5 animate-pulse">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-14 bg-gray-100 dark:bg-gray-800 rounded-xl" />
            ))}
          </div>
        ) : transactions.length === 0 ? (
          <p className="text-center text-xs text-gray-500 py-6">এখনো কোনো লেনদেন যোগ করা হয়নি।</p>
        ) : (
          <div className="divide-y divide-gray-100 dark:divide-gray-800">
            {transactions.slice(0, 6).map((tx) => {
              const isInc = tx.type === 'income';
              return (
                <button
                  key={tx.id}
                  onClick={() => setSelectedTx(tx)}
                  className="w-full py-3 flex items-center justify-between text-left hover:bg-gray-50 dark:hover:bg-gray-800/40 px-1 rounded-lg"
                >
                  <div className="min-w-0 pr-3">
                    <p className="text-sm font-semibold truncate">{tx.description}</p>
                    <p className="text-[11px] text-gray-500">
                      {tx.categoryName} • {formatDateBn(tx.date)}
                    </p>
                  </div>
                  <span className={`text-sm font-bold shrink-0 ${isInc ? 'text-brand-600' : 'text-rose-600'}`}>
                    {isInc ? '+' : '-'} {formatCurrency(tx.amount)}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <TransactionFormModal isOpen={modalOpen} onClose={() => setModalOpen(false)} defaultType={modalType} onSuccess={reloadAll} />
      <TransactionDetailsModal
        tx={selectedTx}
        isOpen={!!selectedTx}
        onClose={() => setSelectedTx(null)}
        onDelete={async (txId) => {
          await softDeletePersonalTransaction(user.uid, txId);
          await reloadAll();
        }}
      />
    </div>
  );
}
