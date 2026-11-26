import { useState, useEffect, useCallback } from 'react';
import { Plus, CheckCircle2, History } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import Modal from '../ui/Modal';
import { createDebtRecord, recordDebtPayment, fetchUserDebts, fetchDebtPayments } from '../../services/transactions/debtService';
import { formatCurrency, formatDateBn, localDate } from '../../utils/formatters';

const emptyForm = () => ({ personName: '', phone: '', totalAmount: '', issueDate: localDate(), dueDate: '', note: '' });

export default function DebtManager({ onChanged }) {
  const { user } = useAuth();
  const [debts, setDebts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('receivable'); // 'receivable' | 'payable'
  const [addOpen, setAddOpen] = useState(false);
  const [selectedDebt, setSelectedDebt] = useState(null);
  const [history, setHistory] = useState([]);
  const [payAmount, setPayAmount] = useState('');
  const [form, setForm] = useState(emptyForm());
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const loadDebts = useCallback(async () => {
    if (!user) return;
    try {
      setDebts(await fetchUserDebts(user.uid));
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadDebts();
  }, [loadDebts]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await createDebtRecord(user.uid, { ...form, type: activeTab });
      setForm(emptyForm());
      setAddOpen(false);
      await loadDebts();
      onChanged?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const openDetails = async (debt) => {
    setSelectedDebt(debt);
    setPayAmount('');
    setError('');
    try {
      setHistory(await fetchDebtPayments(user.uid, debt.debtId));
    } catch {
      setHistory([]);
    }
  };

  const handlePayment = async (e) => {
    e.preventDefault();
    if (!selectedDebt) return;
    setError('');
    setBusy(true);
    try {
      await recordDebtPayment(user.uid, selectedDebt.debtId, { amount: payAmount, date: localDate() });
      setSelectedDebt(null);
      await loadDebts();
      onChanged?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const filtered = debts.filter((d) => d.type === activeTab);
  const isRec = activeTab === 'receivable';

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="grid grid-cols-2 bg-gray-100 dark:bg-gray-800 p-1 rounded-xl">
          <button
            onClick={() => setActiveTab('receivable')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition ${
              isRec ? 'bg-brand-600 text-white' : 'text-gray-600 dark:text-gray-400'
            }`}
          >
            আমি টাকা পাবো
          </button>
          <button
            onClick={() => setActiveTab('payable')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition ${
              !isRec ? 'bg-rose-600 text-white' : 'text-gray-600 dark:text-gray-400'
            }`}
          >
            আমাকে দিতে হবে
          </button>
        </div>
        <button
          onClick={() => {
            setError('');
            setAddOpen(true);
          }}
          className="btn bg-gray-900 dark:bg-brand-600 text-white"
        >
          <Plus className="w-4 h-4" />
          <span>যুক্ত করুন</span>
        </button>
      </div>

      <div className="space-y-2.5">
        {loading ? (
          <div className="h-16 card animate-pulse" />
        ) : filtered.length === 0 ? (
          <div className="card p-8 text-center text-xs text-gray-500">কোনো ধার-দেনার হিসাব পাওয়া যায়নি।</div>
        ) : (
          filtered.map((item) => (
            <div
              key={item.id}
              onClick={() => openDetails(item)}
              className="card p-4 flex items-center justify-between cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800/40"
            >
              <div className="min-w-0 pr-3">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-bold truncate">{item.personName}</p>
                  {item.status === 'settled' && (
                    <span className="text-[10px] px-2 py-0.5 bg-emerald-100 text-emerald-700 rounded-full flex items-center gap-1 shrink-0">
                      <CheckCircle2 className="w-3 h-3" /> পরিশোধিত
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-gray-500 mt-0.5">
                  তারিখ: {formatDateBn(item.issueDate)} • মোট: {formatCurrency(item.totalAmount)}
                  {item.dueDate && ` • মেয়াদ: ${formatDateBn(item.dueDate)}`}
                </p>
              </div>
              <div className="text-right shrink-0">
                <p className="text-[11px] text-gray-400">বাকি আছে</p>
                <p className={`text-sm font-bold ${isRec ? 'text-brand-600' : 'text-rose-600'}`}>
                  {formatCurrency(item.remainingAmount)}
                </p>
              </div>
            </div>
          ))
        )}
      </div>

      {/* নতুন ধার-দেনা */}
      <Modal
        isOpen={addOpen}
        onClose={() => setAddOpen(false)}
        title={isRec ? 'নতুন পাওনা হিসাব (আমি পাবো)' : 'নতুন দেনা হিসাব (দিতে হবে)'}
      >
        <form onSubmit={handleCreate} className="space-y-3">
          {error && <p className="text-xs text-red-500">{error}</p>}
          <div>
            <label className="label">ব্যক্তির নাম *</label>
            <input
              required
              value={form.personName}
              onChange={(e) => setForm({ ...form, personName: e.target.value })}
              placeholder="যেমন: করিম সাহেব"
              className="input"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">টাকার পরিমাণ (৳) *</label>
              <input
                required
                type="number"
                min="1"
                step="any"
                value={form.totalAmount}
                onChange={(e) => setForm({ ...form, totalAmount: e.target.value })}
                className="input"
              />
            </div>
            <div>
              <label className="label">ফোন (ঐচ্ছিক)</label>
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="input"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">দেওয়া/নেওয়ার তারিখ</label>
              <input
                type="date"
                value={form.issueDate}
                onChange={(e) => setForm({ ...form, issueDate: e.target.value })}
                className="input"
              />
            </div>
            <div>
              <label className="label">পরিশোধের সম্ভাব্য তারিখ</label>
              <input
                type="date"
                value={form.dueDate}
                onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                className="input"
              />
            </div>
          </div>
          <div>
            <label className="label">নোট</label>
            <input value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} className="input" />
          </div>
          <button type="submit" disabled={busy} className="btn-primary w-full py-2.5 text-sm">
            {busy ? 'সংরক্ষণ হচ্ছে...' : 'সংরক্ষণ করুন'}
          </button>
        </form>
      </Modal>

      {/* আংশিক পরিশোধ ও ইতিহাস */}
      <Modal
        isOpen={!!selectedDebt}
        onClose={() => setSelectedDebt(null)}
        title={`${selectedDebt?.personName || ''} - লেনদেনের ইতিহাস`}
      >
        {selectedDebt && (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-2 text-center bg-gray-50 dark:bg-gray-800 p-3 rounded-xl text-xs">
              <div>
                <p className="text-gray-500">মোট টাকা</p>
                <p className="font-bold mt-0.5">{formatCurrency(selectedDebt.totalAmount)}</p>
              </div>
              <div>
                <p className="text-gray-500">পরিশোধিত</p>
                <p className="font-bold text-brand-600 mt-0.5">{formatCurrency(selectedDebt.paidAmount)}</p>
              </div>
              <div>
                <p className="text-gray-500">বাকি</p>
                <p className="font-bold text-rose-600 mt-0.5">{formatCurrency(selectedDebt.remainingAmount)}</p>
              </div>
            </div>

            {error && <p className="text-xs text-red-500">{error}</p>}

            {selectedDebt.remainingAmount > 0 && (
              <form onSubmit={handlePayment} className="flex gap-2">
                <input
                  type="number"
                  required
                  min="1"
                  step="any"
                  max={selectedDebt.remainingAmount}
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  placeholder="আংশিক বা পূর্ণ পরিমাণ..."
                  className="input flex-1"
                />
                <button type="submit" disabled={busy} className="btn-primary shrink-0">
                  জমা নিন
                </button>
              </form>
            )}

            <div className="space-y-2">
              <h4 className="text-xs font-bold flex items-center gap-1 text-gray-500">
                <History className="w-3.5 h-3.5" /> কিস্তি / পরিশোধের ইতিহাস
              </h4>
              {history.length === 0 ? (
                <p className="text-xs text-gray-400">এখনো কোনো কিস্তি পরিশোধ হয়নি।</p>
              ) : (
                history.map((p) => (
                  <div key={p.id} className="flex justify-between text-xs p-2.5 bg-gray-50 dark:bg-gray-800/60 rounded-lg">
                    <span>{formatDateBn(p.date)}</span>
                    <span className="font-bold text-brand-600">{formatCurrency(p.amount)}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
