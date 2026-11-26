import { useState } from 'react';
import { Copy, Check, Trash2, ExternalLink } from 'lucide-react';
import Modal from '../ui/Modal';
import { formatCurrency, formatDateBn } from '../../utils/formatters';

export default function TransactionDetailsModal({ tx, isOpen, onClose, onDelete }) {
  const [copied, setCopied] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  if (!tx) return null;
  const isIncome = tx.type === 'income';

  const copyId = async () => {
    try {
      await navigator.clipboard.writeText(tx.transactionId);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* ignore */
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('আপনি কি এই লেনদেনটি ট্র্যাশে পাঠাতে চান? পরে রিস্টোর করতে পারবেন।')) return;
    setDeleting(true);
    setError('');
    try {
      await onDelete(tx.transactionId);
      onClose();
    } catch (e) {
      setError(e.message || 'মুছে ফেলা যায়নি।');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="লেনদেনের বিস্তারিত">
      <div className="space-y-4">
        <div className="text-center py-3 bg-gray-50 dark:bg-gray-800/60 rounded-2xl">
          <span
            className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-medium mb-1 ${
              isIncome ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
            }`}
          >
            {isIncome ? 'আয় (Income)' : 'ব্যয় (Expense)'}
          </span>
          <h3 className={`text-2xl font-bold ${isIncome ? 'text-brand-600' : 'text-rose-600'}`}>
            {isIncome ? '+' : '-'} {formatCurrency(tx.amount)}
          </h3>
          <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mt-1">{tx.description}</p>
        </div>

        <div className="space-y-2.5 text-sm divide-y divide-gray-100 dark:divide-gray-800">
          <div className="flex justify-between items-center pt-1">
            <span className="text-gray-500 text-xs">Transaction ID</span>
            <button
              onClick={copyId}
              className="flex items-center gap-1.5 font-mono text-xs bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded-lg"
            >
              <span>{tx.transactionId}</span>
              {copied ? <Check className="w-3.5 h-3.5 text-brand-600" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          </div>
          <div className="flex justify-between pt-2.5">
            <span className="text-gray-500 text-xs">ক্যাটাগরি</span>
            <span className="font-medium text-xs">{tx.categoryName}</span>
          </div>
          <div className="flex justify-between pt-2.5">
            <span className="text-gray-500 text-xs">তারিখ ও সময়</span>
            <span className="font-medium text-xs">
              {formatDateBn(tx.date)} {tx.time && `• ${tx.time}`}
            </span>
          </div>
          <div className="flex justify-between pt-2.5">
            <span className="text-gray-500 text-xs">পেমেন্ট মাধ্যম</span>
            <span className="font-medium text-xs">{tx.paymentMethod}</span>
          </div>
          {tx.note && (
            <div className="pt-2.5">
              <span className="text-gray-500 text-xs block mb-1">নোট</span>
              <p className="text-xs bg-gray-50 dark:bg-gray-800 p-2.5 rounded-xl">{tx.note}</p>
            </div>
          )}
        </div>

        {tx.receiptUrl && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs text-gray-500">সংযুক্ত রিসিট</span>
              <a
                href={tx.receiptUrl}
                target="_blank"
                rel="noreferrer"
                className="text-xs text-brand-600 flex items-center gap-1 hover:underline"
              >
                <span>পূর্ণ ছবি দেখুন</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
            <img
              src={tx.receiptUrl}
              alt="রিসিট"
              className="w-full max-h-48 object-cover rounded-xl border border-gray-100 dark:border-gray-800"
            />
          </div>
        )}

        {error && <p className="text-xs text-red-500">{error}</p>}

        {onDelete && (
          <button
            onClick={handleDelete}
            disabled={deleting}
            className="w-full py-2.5 rounded-xl border border-rose-200 dark:border-rose-900/50 text-rose-600 text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-rose-50 dark:hover:bg-rose-900/20 disabled:opacity-60"
          >
            <Trash2 className="w-4 h-4" />
            <span>{deleting ? 'মুছে ফেলা হচ্ছে...' : 'লেনদেনটি মুছুন (Archive)'}</span>
          </button>
        )}
      </div>
    </Modal>
  );
}
