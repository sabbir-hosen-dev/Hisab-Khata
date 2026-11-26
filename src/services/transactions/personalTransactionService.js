import { collection, doc, runTransaction, serverTimestamp, query, where, getDocs } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { generateTransactionId, round2, tsMillis } from '../../utils/formatters';

const n = (v) => Number(v) || 0;

const sortTx = (list) =>
  list.sort((a, b) => (b.date || '').localeCompare(a.date || '') || tsMillis(b.createdAt) - tsMillis(a.createdAt));

/**
 * Atomic আয়/ব্যয় যোগ: লেনদেন + ব্যালেন্স একই Firestore Transaction-এ।
 * idempotencyKey একই থাকলে ডাবল সাবমিট হলে Duplicate এরর দেয়।
 */
export const addPersonalTransaction = async (userId, payload, idempotencyKey) => {
  const amount = Number(payload.amount);
  if (!amount || amount <= 0) throw new Error('সঠিক টাকার পরিমাণ দিন।');
  if (!['income', 'expense'].includes(payload.type)) throw new Error('লেনদেনের ধরন সঠিক নয়।');

  const txId = idempotencyKey || generateTransactionId(payload.type === 'income' ? 'INC' : 'EXP');
  const userRef = doc(db, 'users', userId);
  const txRef = doc(db, 'personalTransactions', txId);

  await runTransaction(db, async (t) => {
    const existingTx = await t.get(txRef);
    if (existingTx.exists()) {
      const err = new Error('এই লেনদেনটি ইতিমধ্যে সংরক্ষিত হয়েছে (Duplicate)।');
      err.code = 'duplicate';
      throw err;
    }
    const userSnap = await t.get(userRef);
    if (!userSnap.exists()) throw new Error('ব্যবহারকারীর প্রোফাইল পাওয়া যায়নি।');

    const u = userSnap.data();
    const isIncome = payload.type === 'income';

    t.set(txRef, {
      transactionId: txId,
      userId,
      type: payload.type,
      amount,
      category: payload.category,
      categoryName: payload.categoryName,
      description: payload.description || payload.categoryName,
      date: payload.date,
      time: payload.time || '',
      paymentMethod: payload.paymentMethod || 'নগদ (Cash)',
      note: payload.note || '',
      receiptUrl: payload.receiptUrl || '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    t.update(userRef, {
      currentBalance: round2(isIncome ? n(u.currentBalance) + amount : n(u.currentBalance) - amount),
      totalIncome: isIncome ? round2(n(u.totalIncome) + amount) : n(u.totalIncome),
      totalExpense: !isIncome ? round2(n(u.totalExpense) + amount) : n(u.totalExpense),
    });
  });

  return txId;
};

/** Soft Delete: personalTransactionArchives-এ সরিয়ে ব্যালেন্স সমন্বয় */
export const softDeletePersonalTransaction = async (userId, transactionId) => {
  const userRef = doc(db, 'users', userId);
  const txRef = doc(db, 'personalTransactions', transactionId);
  const archiveRef = doc(db, 'personalTransactionArchives', transactionId);

  await runTransaction(db, async (t) => {
    const txSnap = await t.get(txRef);
    const userSnap = await t.get(userRef);
    if (!txSnap.exists() || !userSnap.exists()) throw new Error('লেনদেনটি খুঁজে পাওয়া যায়নি।');

    const tx = txSnap.data();
    const u = userSnap.data();
    const amt = n(tx.amount);
    const isIncome = tx.type === 'income';

    t.set(archiveRef, { ...tx, deletedBy: userId, deletedAt: serverTimestamp() });
    t.delete(txRef);
    t.update(userRef, {
      currentBalance: round2(isIncome ? n(u.currentBalance) - amt : n(u.currentBalance) + amt),
      totalIncome: isIncome ? Math.max(0, round2(n(u.totalIncome) - amt)) : n(u.totalIncome),
      totalExpense: !isIncome ? Math.max(0, round2(n(u.totalExpense) - amt)) : n(u.totalExpense),
    });
  });
};

/** আর্কাইভ থেকে ফেরত আনা ও ব্যালেন্সে পুনরায় প্রয়োগ */
export const restorePersonalTransaction = async (userId, transactionId) => {
  const userRef = doc(db, 'users', userId);
  const archiveRef = doc(db, 'personalTransactionArchives', transactionId);
  const txRef = doc(db, 'personalTransactions', transactionId);

  await runTransaction(db, async (t) => {
    const archSnap = await t.get(archiveRef);
    const userSnap = await t.get(userRef);
    if (!archSnap.exists() || !userSnap.exists()) throw new Error('আর্কাইভ ডাটা পাওয়া যায়নি।');

    // eslint-disable-next-line no-unused-vars
    const { deletedAt, deletedBy, ...restored } = archSnap.data();
    const u = userSnap.data();
    const amt = n(restored.amount);
    const isIncome = restored.type === 'income';

    t.set(txRef, { ...restored, updatedAt: serverTimestamp() });
    t.delete(archiveRef);
    t.update(userRef, {
      currentBalance: round2(isIncome ? n(u.currentBalance) + amt : n(u.currentBalance) - amt),
      totalIncome: isIncome ? round2(n(u.totalIncome) + amt) : n(u.totalIncome),
      totalExpense: !isIncome ? round2(n(u.totalExpense) + amt) : n(u.totalExpense),
    });
  });
};

// ক্লায়েন্ট-সাইডে সাজানো হয়, তাই আলাদা Composite Index লাগে না
export const fetchPersonalTransactions = async (userId) => {
  const snap = await getDocs(query(collection(db, 'personalTransactions'), where('userId', '==', userId)));
  return sortTx(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
};

export const fetchArchivedTransactions = async (userId) => {
  const snap = await getDocs(query(collection(db, 'personalTransactionArchives'), where('userId', '==', userId)));
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => tsMillis(b.deletedAt) - tsMillis(a.deletedAt))
    .slice(0, 100);
};
