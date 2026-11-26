import { useState, useEffect, useRef } from 'react';
import Modal from '../ui/Modal';
import ImageUploader from '../ui/ImageUploader';
import { addGroupTransaction } from '../../services/groups/groupService';
import { useAuth } from '../../contexts/AuthContext';
import { generateTransactionId, localDate, localTime, round2 } from '../../utils/formatters';
import { splitEqually } from '../../utils/groupSettlement';

const SPLIT_MODES = [
  { id: 'equal', label: 'সমান ভাগ (Equal)' },
  { id: 'selected', label: 'নির্দিষ্ট সদস্য' },
  { id: 'custom', label: 'নির্দিষ্ট টাকা (Custom)' },
  { id: 'percentage', label: 'শতকরা (%)' },
];

export default function GroupTransactionModal({ isOpen, onClose, groupId, members = [], onSuccess }) {
  const { user } = useAuth();
  const activeMembers = members.filter((m) => m.status === 'active');

  const [type, setType] = useState('expense'); // deposit | expense
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [paidBy, setPaidBy] = useState(user?.uid || '');
  const [paymentSource, setPaymentSource] = useState('out_of_pocket'); // shared_pool | out_of_pocket
  const [splitMode, setSplitMode] = useState('equal');
  const [selectedIds, setSelectedIds] = useState([]);
  const [customValues, setCustomValues] = useState({});
  const [receiptUrl, setReceiptUrl] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const keyBase = useRef('');

  // মডাল খুললে ফর্ম রিসেট
  useEffect(() => {
    if (!isOpen) return;
    setType('expense');
    setAmount('');
    setDescription('');
    setPaidBy(user?.uid || '');
    setPaymentSource('out_of_pocket');
    setSplitMode('equal');
    setSelectedIds(activeMembers.map((m) => m.userId));
    setCustomValues({});
    setReceiptUrl('');
    setError('');
    keyBase.current = generateTransactionId('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const computeShares = () => {
    const total = Number(amount) || 0;
    if (type === 'deposit' || total <= 0) return {};

    if (splitMode === 'equal') return splitEqually(total, activeMembers.map((m) => m.userId));

    if (splitMode === 'selected') {
      if (selectedIds.length === 0) throw new Error('কমপক্ষে ১ জন সদস্য নির্বাচন করুন।');
      return splitEqually(total, selectedIds);
    }

    if (splitMode === 'custom') {
      const shares = {};
      let sum = 0;
      activeMembers.forEach((m) => {
        const val = round2(customValues[m.userId]);
        if (val > 0) shares[m.userId] = val;
        sum += val;
      });
      if (Math.abs(sum - total) > 0.01) {
        throw new Error(`সদস্যদের অংশের যোগফল (${round2(sum)}৳) মোট খরচের (${total}৳) সমান হতে হবে।`);
      }
      return shares;
    }

    // percentage
    const entries = activeMembers
      .map((m) => ({ id: m.userId, pct: Number(customValues[m.userId]) || 0 }))
      .filter((e) => e.pct > 0);
    const pctSum = entries.reduce((s, e) => s + e.pct, 0);
    if (Math.abs(pctSum - 100) > 0.1) throw new Error(`শতকরা হারের যোগফল ১০০% হতে হবে (বর্তমানে ${round2(pctSum)}%)।`);
    const shares = {};
    let used = 0;
    entries.forEach((e) => {
      shares[e.id] = round2((total * e.pct) / 100);
      used += shares[e.id];
    });
    const lastId = entries[entries.length - 1].id;
    shares[lastId] = round2(shares[lastId] + (total - used)); // রাউন্ডিং সমন্বয়
    return shares;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const shares = computeShares();
      const prefix = type === 'deposit' ? 'GDEP' : 'GEXP';
      await addGroupTransaction(
        groupId,
        user.uid,
        {
          type,
          amount: Number(amount),
          description: description.trim(),
          paidBy: type === 'expense' && paymentSource === 'shared_pool' ? user.uid : paidBy,
          paymentSource: type === 'deposit' ? 'shared_pool' : paymentSource,
          splitMode,
          shares,
          date: localDate(),
          time: localTime(),
          receiptUrl,
        },
        { idempotencyKey: `${prefix}${keyBase.current}`, notifyIds: activeMembers.map((m) => m.userId) }
      );
      if (onSuccess) await onSuccess();
      onClose();
    } catch (err) {
      setError(err.message || 'সংরক্ষণ করা যায়নি।');
    } finally {
      setSubmitting(false);
    }
  };

  const showPaidBy = type === 'deposit' || paymentSource === 'out_of_pocket';

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={type === 'deposit' ? 'গ্রুপ ফান্ডে টাকা জমা' : 'নতুন গ্রুপ খরচ'}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 p-1 bg-gray-100 dark:bg-gray-800 rounded-xl">
          <button
            type="button"
            onClick={() => setType('expense')}
            className={`py-2 text-xs font-semibold rounded-lg ${type === 'expense' ? 'bg-rose-600 text-white' : 'text-gray-500'}`}
          >
            গ্রুপ খরচ (Expense)
          </button>
          <button
            type="button"
            onClick={() => setType('deposit')}
            className={`py-2 text-xs font-semibold rounded-lg ${type === 'deposit' ? 'bg-brand-600 text-white' : 'text-gray-500'}`}
          >
            ফান্ড জমা (Deposit)
          </button>
        </div>

        {error && <div className="p-2.5 bg-red-50 dark:bg-red-900/20 text-red-600 text-xs rounded-xl">{error}</div>}

        <div>
          <label className="label">টাকার পরিমাণ (৳) *</label>
          <input
            type="number" required min="1" step="any" inputMode="decimal" value={amount}
            onChange={(e) => setAmount(e.target.value)} placeholder="0.00" className="input text-lg font-bold"
          />
        </div>

        <div>
          <label className="label">বিবরণ *</label>
          <input
            type="text" required value={description} onChange={(e) => setDescription(e.target.value)}
            placeholder={type === 'deposit' ? 'যেমন: মাসিক ফান্ড জমা' : 'যেমন: বাজার খরচ / বাসাভাড়া'} className="input"
          />
        </div>

        {showPaidBy && (
          <div>
            <label className="label">{type === 'deposit' ? 'কে টাকা জমা দিয়েছেন?' : 'কে টাকা পরিশোধ করেছেন?'}</label>
            <select value={paidBy} onChange={(e) => setPaidBy(e.target.value)} className="input">
              {activeMembers.map((m) => (
                <option key={m.userId} value={m.userId}>{m.name}</option>
              ))}
            </select>
          </div>
        )}

        {type === 'expense' && (
          <>
            <div>
              <label className="label">টাকার উৎস (Payment Source)</label>
              <select value={paymentSource} onChange={(e) => setPaymentSource(e.target.value)} className="input">
                <option value="out_of_pocket">নিজের পকেট থেকে দিয়েছেন (Member Pocket)</option>
                <option value="shared_pool">গ্রুপের জমা ফান্ড থেকে দিয়েছেন (Shared Pool)</option>
              </select>
            </div>

            <div className="space-y-2">
              <label className="label">খরচ বণ্টন পদ্ধতি (Expense Split)</label>
              <div className="grid grid-cols-2 gap-1.5">
                {SPLIT_MODES.map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => setSplitMode(mode.id)}
                    className={`py-1.5 px-2 text-xs rounded-lg border transition ${
                      splitMode === mode.id
                        ? 'border-brand-600 bg-brand-50 dark:bg-brand-900/30 text-brand-700 dark:text-brand-400 font-semibold'
                        : 'border-gray-200 dark:border-gray-700 text-gray-500'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>

              {splitMode !== 'equal' && (
                <div className="p-3 bg-gray-50 dark:bg-gray-800/60 rounded-xl space-y-2">
                  {activeMembers.map((m) => (
                    <div key={m.userId} className="flex items-center justify-between text-xs gap-2">
                      <span className="truncate">{m.name}</span>
                      {splitMode === 'selected' ? (
                        <input
                          type="checkbox"
                          className="w-4 h-4 accent-emerald-600"
                          checked={selectedIds.includes(m.userId)}
                          onChange={(e) =>
                            setSelectedIds((prev) => (e.target.checked ? [...prev, m.userId] : prev.filter((id) => id !== m.userId)))
                          }
                        />
                      ) : (
                        <input
                          type="number" min="0" step="any" inputMode="decimal"
                          placeholder={splitMode === 'percentage' ? '%' : '৳'}
                          value={customValues[m.userId] || ''}
                          onChange={(e) => setCustomValues({ ...customValues, [m.userId]: e.target.value })}
                          className="input !w-24 !py-1 !px-2 text-xs"
                        />
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}

        <ImageUploader value={receiptUrl} onChange={setReceiptUrl} />

        <button type="submit" disabled={submitting} className="btn-primary w-full py-3 text-sm">
          {submitting ? 'সংরক্ষণ হচ্ছে...' : 'স্থায়ীভাবে সংরক্ষণ করুন'}
        </button>
        <p className="text-[11px] text-gray-400 text-center">গ্রুপের লেনদেন একবার সংরক্ষিত হলে মুছে ফেলা যায় না; ভুল হলে এডিট অনুরোধ বা রিভার্স করতে হবে।</p>
      </form>
    </Modal>
  );
}
