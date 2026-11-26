import { useState, useEffect, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import Modal from '../ui/Modal';
import ImageUploader from '../ui/ImageUploader';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, PAYMENT_METHODS } from '../../constants/categories';
import { addPersonalTransaction } from '../../services/transactions/personalTransactionService';
import { checkBudgetAlerts } from '../../services/planning/planningService';
import { useAuth } from '../../contexts/AuthContext';
import { generateTransactionId, localDate, localMonth, localTime } from '../../utils/formatters';

const txSchema = z.object({
  amount: z.coerce.number({ invalid_type_error: 'সঠিক টাকার পরিমাণ দিন' }).positive('টাকার পরিমাণ ০-এর বেশি হতে হবে'),
  category: z.string().min(1, 'ক্যাটাগরি নির্বাচন করুন'),
  description: z.string().optional(),
  date: z.string().min(1, 'তারিখ দিন'),
  time: z.string().optional(),
  paymentMethod: z.string().min(1),
  note: z.string().optional(),
});

const listFor = (type) => (type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES);

const getDefaults = (type) => ({
  amount: '',
  category: listFor(type)[0].id,
  description: '',
  date: localDate(),
  time: localTime(),
  paymentMethod: PAYMENT_METHODS[0],
  note: '',
});

export default function TransactionFormModal({ isOpen, onClose, defaultType = 'expense', onSuccess }) {
  const { user } = useAuth();
  const [txType, setTxType] = useState(defaultType);
  const [receiptUrl, setReceiptUrl] = useState('');
  const [submitError, setSubmitError] = useState('');
  const keyBase = useRef('');

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(txSchema), defaultValues: getDefaults(defaultType) });

  // মডাল খুললেই ফর্ম রিসেট + নতুন Idempotency Key (ডাবল সাবমিট ঠেকাতে)
  useEffect(() => {
    if (!isOpen) return;
    setTxType(defaultType);
    reset(getDefaults(defaultType));
    setReceiptUrl('');
    setSubmitError('');
    keyBase.current = generateTransactionId('');
  }, [isOpen, defaultType, reset]);

  const categories = listFor(txType);

  const handleTypeSwitch = (newType) => {
    setTxType(newType);
    setValue('category', listFor(newType)[0].id);
  };

  const onSubmit = async (data) => {
    setSubmitError('');
    try {
      const selectedCat = categories.find((c) => c.id === data.category);
      const key = `${txType === 'income' ? 'INC' : 'EXP'}${keyBase.current}`;
      await addPersonalTransaction(
        user.uid,
        { ...data, type: txType, categoryName: selectedCat?.name || data.category, receiptUrl },
        key
      );
      if (txType === 'expense') {
        // বাজেট সতর্কতা (ব্যর্থ হলে মূল কাজে প্রভাব নেই)
        checkBudgetAlerts(user.uid, {
          category: data.category,
          categoryName: selectedCat?.name || data.category,
          month: data.date.slice(0, 7) || localMonth(),
        }).catch(() => {});
      }
      if (onSuccess) await onSuccess();
      onClose();
    } catch (err) {
      setSubmitError(err.message || 'লেনদেন সংরক্ষণ করা যায়নি।');
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={txType === 'income' ? 'নতুন আয় যোগ করুন' : 'নতুন খরচ যোগ করুন'}>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid grid-cols-2 p-1 bg-gray-100 dark:bg-gray-800 rounded-xl">
          <button
            type="button"
            onClick={() => handleTypeSwitch('expense')}
            className={`py-2 text-xs font-semibold rounded-lg transition ${
              txType === 'expense' ? 'bg-rose-600 text-white shadow-sm' : 'text-gray-600 dark:text-gray-400'
            }`}
          >
            ব্যয় / খরচ (-)
          </button>
          <button
            type="button"
            onClick={() => handleTypeSwitch('income')}
            className={`py-2 text-xs font-semibold rounded-lg transition ${
              txType === 'income' ? 'bg-brand-600 text-white shadow-sm' : 'text-gray-600 dark:text-gray-400'
            }`}
          >
            আয় (+)
          </button>
        </div>

        {submitError && (
          <p className="text-xs text-red-500 bg-red-50 dark:bg-red-900/20 p-2.5 rounded-xl">{submitError}</p>
        )}

        <div>
          <label className="label">টাকার পরিমাণ (৳) *</label>
          <input
            type="number"
            step="any"
            inputMode="decimal"
            {...register('amount')}
            placeholder="0.00"
            className="input text-lg font-bold"
          />
          {errors.amount && <p className="text-xs text-red-500 mt-1">{errors.amount.message}</p>}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="label">ক্যাটাগরি *</label>
            <select {...register('category')} className="input">
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">পেমেন্ট মাধ্যম</label>
            <select {...register('paymentMethod')} className="input">
              {PAYMENT_METHODS.map((pm) => (
                <option key={pm} value={pm}>
                  {pm}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="label">বিবরণ (Description)</label>
          <input
            type="text"
            {...register('description')}
            placeholder={txType === 'income' ? 'যেমন: অক্টোবর মাসের বেতন' : 'যেমন: দুপুরের খাবার / বাজার'}
            className="input"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">তারিখ *</label>
            <input type="date" {...register('date')} className="input" />
            {errors.date && <p className="text-xs text-red-500 mt-1">{errors.date.message}</p>}
          </div>
          <div>
            <label className="label">সময়</label>
            <input type="time" {...register('time')} className="input" />
          </div>
        </div>

        <div>
          <label className="label">নোট (ঐচ্ছিক)</label>
          <input type="text" {...register('note')} placeholder="অতিরিক্ত কোনো তথ্য..." className="input" />
        </div>

        <ImageUploader value={receiptUrl} onChange={setReceiptUrl} />

        <button
          type="submit"
          disabled={isSubmitting}
          className={`w-full py-3 rounded-xl text-white font-semibold text-sm transition disabled:opacity-60 ${
            txType === 'income' ? 'bg-brand-600 hover:bg-brand-700' : 'bg-rose-600 hover:bg-rose-700'
          }`}
        >
          {isSubmitting ? 'সংরক্ষণ হচ্ছে...' : txType === 'income' ? 'আয় সংরক্ষণ করুন' : 'খরচ সংরক্ষণ করুন'}
        </button>
      </form>
    </Modal>
  );
}
