import { collection, doc, runTransaction, serverTimestamp, query, where, getDocs } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { generateTransactionId, round2, tsMillis } from '../../utils/formatters';

export const createDebtRecord = async (userId, payload) => {
  const totalAmount = Number(payload.totalAmount);
  if (!totalAmount || totalAmount <= 0) throw new Error('সঠিক টাকার পরিমাণ দিন।');
  if (!payload.personName?.trim()) throw new Error('ব্যক্তির নাম দিন।');

  const debtId = generateTransactionId('DBT');
  await runTransaction(db, async (tx) => {
    tx.set(doc(db, 'debts', debtId), {
      debtId,
      userId,
      type: payload.type, // 'receivable' (আমি পাবো) | 'payable' (দিতে হবে)
      personName: payload.personName.trim(),
      phone: payload.phone || '',
      totalAmount,
      paidAmount: 0,
      remainingAmount: totalAmount,
      issueDate: payload.issueDate,
      dueDate: payload.dueDate || '',
      note: payload.note || '',
      status: 'unpaid', // 'unpaid' | 'partial' | 'settled'
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });
  return debtId;
};

/** আংশিক বা পূর্ণ পরিশোধ রেকর্ড */
export const recordDebtPayment = async (userId, debtId, paymentPayload) => {
  const payAmt = Number(paymentPayload.amount);
  if (!payAmt || payAmt <= 0) throw new Error('পরিশোধের পরিমাণ ০-এর বেশি হতে হবে।');

  const debtRef = doc(db, 'debts', debtId);
  const paymentId = generateTransactionId('DPM');
  const paymentRef = doc(db, 'debtPayments', paymentId);

  await runTransaction(db, async (tx) => {
    const debtSnap = await tx.get(debtRef);
    if (!debtSnap.exists()) throw new Error('ধার-দেনার রেকর্ড খুঁজে পাওয়া যায়নি।');
    const debt = debtSnap.data();
    if (debt.userId !== userId) throw new Error('অনুমতি নেই।');
    if (payAmt > debt.remainingAmount + 0.001) {
      throw new Error(`বাকি টাকার (${debt.remainingAmount}৳) চেয়ে বেশি পরিশোধ করা যাবে না।`);
    }

    const newPaid = round2(debt.paidAmount + payAmt);
    const newRemaining = round2(debt.totalAmount - newPaid);

    tx.set(paymentRef, {
      paymentId,
      debtId,
      userId,
      amount: payAmt,
      date: paymentPayload.date,
      paymentMethod: paymentPayload.paymentMethod || 'নগদ (Cash)',
      note: paymentPayload.note || '',
      createdAt: serverTimestamp(),
    });
    tx.update(debtRef, {
      paidAmount: newPaid,
      remainingAmount: newRemaining,
      status: newRemaining <= 0 ? 'settled' : 'partial',
      updatedAt: serverTimestamp(),
    });
  });
};

export const fetchUserDebts = async (userId) => {
  const snap = await getDocs(query(collection(db, 'debts'), where('userId', '==', userId)));
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => tsMillis(b.createdAt) - tsMillis(a.createdAt));
};

// Security Rules মেলাতে userId শর্ত বাধ্যতামূলক
export const fetchDebtPayments = async (userId, debtId) => {
  const snap = await getDocs(
    query(collection(db, 'debtPayments'), where('userId', '==', userId), where('debtId', '==', debtId))
  );
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => tsMillis(b.createdAt) - tsMillis(a.createdAt));
};
