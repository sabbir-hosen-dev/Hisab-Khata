import { useState, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, Search, RotateCcw } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { usePersonalFinance } from '../../hooks/usePersonalFinance';
import TransactionFormModal from '../../components/forms/TransactionFormModal';
import TransactionDetailsModal from '../../components/modals/TransactionDetailsModal';
import DebtManager from '../../components/personal/DebtManager';
import PlanningHub from '../../components/personal/PlanningHub';
import { softDeletePersonalTransaction, restorePersonalTransaction } from '../../services/transactions/personalTransactionService';
import { formatCurrency, formatDateBn } from '../../utils/formatters';

const MAIN_TABS = [
  { id: 'transactions', label: 'লেনদেন' },
  { id: 'debts', label: 'ধার-দেনা' },
  { id: 'planning', label: 'বাজেট ও সঞ্চয়' },
];

export default function PersonalAccounting() {
  const { user } = useAuth();
  const { transactions, archives, loading, error, reloadAll } = usePersonalFinance();
  const [params, setParams] = useSearchParams();
  const tab = MAIN_TABS.some((t) => t.id === params.get('tab')) ? params.get('tab') : 'transactions';

  const [filterType, setFilterType] = useState('all'); // all | income | expense | trash
  const [searchQuery, setSearchQuery] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [selectedTx, setSelectedTx] = useState(null);
  const [actionError, setActionError] = useState('');

  const filteredList = useMemo(() => {
    if (filterType === 'trash') return archives;
    const q = searchQuery.trim().toLowerCase();
    return transactions.filter((tx) => {
      const matchType = filterType === 'all' || tx.type === filterType;
      const matchSearch =
        !q ||
        tx.description?.toLowerCase().includes(q) ||
        tx.categoryName?.toLowerCase().includes(q) ||
        tx.transactionId?.toLowerCase().includes(q);
      return matchType && matchSearch;
    });
  }, [transactions, archives, filterType, searchQuery]);

  const handleRestore = async (txId) => {
    setActionError('');
    try {
      await restorePersonalTransaction(user.uid, txId);
      await reloadAll();
    } catch (e) {
      setActionError(e.message || 'রিস্টোর করা যায়নি।');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold">আমার ব্যক্তিগত হিসাব</h2>
          <p className="text-xs text-gray-500">সকল আয়, ব্যয়, ধার-দেনা ও পরিকল্পনা</p>
        </div>
        <button onClick={() => setFormOpen(true)} className="btn-primary">
          <Plus className="w-4 h-4" />
          <span>নতুন হিসাব</span>
        </button>
      </div>

      <div className="grid grid-cols-3 p-1 bg-gray-100 dark:bg-gray-800 rounded-xl">
        {MAIN_TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setParams(t.id === 'transactions' ? {} : { tab: t.id })}
            className={`py-2 text-xs font-semibold rounded-lg transition ${
              tab === t.id ? 'bg-white dark:bg-gray-900 text-brand-700 dark:text-brand-400 shadow-sm' : 'text-gray-600 dark:text-gray-400'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'debts' && <DebtManager />}
      {tab === 'planning' && <PlanningHub transactions={transactions} onDataChanged={reloadAll} />}

      {tab === 'transactions' && (
        <>
          <div className="space-y-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-3" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="বিবরণ, ক্যাটাগরি বা TXN ID দিয়ে খুঁজুন..."
                className="input pl-9 text-xs"
              />
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {[
                { id: 'all', label: 'সব লেনদেন' },
                { id: 'income', label: 'আয়' },
                { id: 'expense', label: 'ব্যয়' },
                { id: 'trash', label: `ট্র্যাশ (${archives.length})` },
              ].map((f) => (
                <button
                  key={f.id}
                  onClick={() => setFilterType(f.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-medium shrink-0 transition ${
                    filterType === f.id
                      ? 'bg-brand-600 text-white'
                      : 'bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-400 border border-gray-200 dark:border-gray-700'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {(error || actionError) && <p className="text-xs text-red-500">{error || actionError}</p>}

          <div className="card divide-y divide-gray-100 dark:divide-gray-800 overflow-hidden">
            {loading ? (
              <div className="p-6 text-center text-xs text-gray-400">লোড হচ্ছে...</div>
            ) : filteredList.length === 0 ? (
              <div className="p-8 text-center text-xs text-gray-500">কোনো লেনদেন পাওয়া যায়নি।</div>
            ) : (
              filteredList.map((tx) => {
                const isInc = tx.type === 'income';
                return (
                  <div
                    key={tx.id}
                    onClick={() => filterType !== 'trash' && setSelectedTx(tx)}
                    className={`p-3.5 flex items-center justify-between ${
                      filterType !== 'trash' ? 'cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800/40' : ''
                    }`}
                  >
                    <div className="min-w-0 pr-3">
                      <p className="text-sm font-semibold truncate">{tx.description}</p>
                      <p className="text-[11px] text-gray-500">
                        {tx.categoryName} • {formatDateBn(tx.date)} • {tx.paymentMethod}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className={`text-sm font-bold ${isInc ? 'text-brand-600' : 'text-rose-600'}`}>
                        {isInc ? '+' : '-'} {formatCurrency(tx.amount)}
                      </span>
                      {filterType === 'trash' && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRestore(tx.transactionId);
                          }}
                          className="p-1.5 bg-brand-50 text-brand-700 rounded-lg text-xs flex items-center gap-1"
                          title="ফিরিয়ে আনুন"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </>
      )}

      <TransactionFormModal isOpen={formOpen} onClose={() => setFormOpen(false)} onSuccess={reloadAll} />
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
