import {
  collection, doc, getDoc, setDoc, updateDoc, runTransaction, serverTimestamp, query, where, getDocs,
} from 'firebase/firestore';
import { db } from '../../config/firebase';
import { generateTransactionId, localDate, round2, tsMillis } from '../../utils/formatters';
import { addPersonalTransaction } from '../transactions/personalTransactionService';
import { createNotification } from '../notifications/notificationService';

// ---------- 1. মাসিক ক্যাটাগরি বাজেট ----------
export const saveCategoryBudget = async (userId, { category, categoryName, limitAmount, month }) => {
  const limit = Number(limitAmount);
  if (!limit || limit <= 0) throw new Error('সঠিক বাজেট সীমা দিন।');
  const budgetId = `${userId}_${month}_${category}`;
  await setDoc(
    doc(db, 'budgets', budgetId),
    { budgetId, userId, category, categoryName, limitAmount: limit, month, updatedAt: serverTimestamp() },
    { merge: true }
  );
};

export const fetchUserBudgets = async (userId, month) => {
  const snap = await getDocs(
    query(collection(db, 'budgets'), where('userId', '==', userId), where('month', '==', month))
  );
  return snap.docs.map((d) => d.data());
};

/** খরচ যোগের পর ৮০% / ১০০% সীমা ছাড়ালে ইন-অ্যাপ নোটিফিকেশন (প্রতি সীমায় একবার) */
export const checkBudgetAlerts = async (userId, { category, categoryName, month }) => {
  const budgetId = `${userId}_${month}_${category}`;
  const bSnap = await getDoc(doc(db, 'budgets', budgetId));
  if (!bSnap.exists()) return null;
  const budget = bSnap.data();

  const txSnap = await getDocs(query(collection(db, 'personalTransactions'), where('userId', '==', userId)));
  const spent = txSnap.docs
    .map((d) => d.data())
    .filter((t) => t.type === 'expense' && t.category === category && t.date?.startsWith(month))
    .reduce((s, t) => s + (Number(t.amount) || 0), 0);

  const pct = (spent / budget.limitAmount) * 100;
  if (pct >= 100) {
    await createNotification({
      id: `BUD_${budgetId}_100`,
      recipientId: userId,
      type: 'budget',
      title: 'বাজেট সীমা অতিক্রম!',
      message: `"${categoryName}" ক্যাটাগরির মাসিক বাজেট ছাড়িয়ে গেছে।`,
      link: '/personal?tab=planning',
    });
    return 'exceeded';
  }
  if (pct >= 80) {
    await createNotification({
      id: `BUD_${budgetId}_80`,
      recipientId: userId,
      type: 'budget',
      title: 'বাজেট সতর্কতা',
      message: `"${categoryName}" ক্যাটাগরির ৮০% বাজেট ব্যবহৃত হয়েছে।`,
      link: '/personal?tab=planning',
    });
    return 'warning';
  }
  return null;
};

// ---------- 2. সঞ্চয় লক্ষ্য (আয় থেকে আলাদা) ----------
export const createSavingsGoal = async (userId, { goalName, targetAmount, targetDate }) => {
  const target = Number(targetAmount);
  if (!goalName?.trim() || !target || target <= 0) throw new Error('লক্ষ্যের নাম ও সঠিক পরিমাণ দিন।');
  const goalId = generateTransactionId('SAV');
  await setDoc(doc(db, 'savingsGoals', goalId), {
    goalId,
    userId,
    goalName: goalName.trim(),
    targetAmount: target,
    currentSavings: 0,
    targetDate: targetDate || '',
    status: 'active',
    createdAt: serverTimestamp(),
  });
};

/** সঞ্চয়ে জমা: বর্তমান ব্যালেন্স থেকে কমে totalSavings-এ যোগ হয়; totalIncome/totalExpense অপরিবর্তিত */
export const depositToSavingsGoal = async (userId, goalId, amount) => {
  const addAmt = Number(amount);
  if (!addAmt || addAmt <= 0) throw new Error('সঠিক পরিমাণ দিন।');
  const goalRef = doc(db, 'savingsGoals', goalId);
  const userRef = doc(db, 'users', userId);

  await runTransaction(db, async (tx) => {
    const goalSnap = await tx.get(goalRef);
    const userSnap = await tx.get(userRef);
    if (!goalSnap.exists() || !userSnap.exists()) throw new Error('তথ্য পাওয়া যায়নি।');
    const goal = goalSnap.data();
    const u = userSnap.data();

    const updated = round2(goal.currentSavings + addAmt);
    tx.update(goalRef, { currentSavings: updated, status: updated >= goal.targetAmount ? 'completed' : 'active' });
    tx.update(userRef, {
      totalSavings: round2((Number(u.totalSavings) || 0) + addAmt),
      currentBalance: round2((Number(u.currentBalance) || 0) - addAmt),
    });
  });
};

export const fetchSavingsGoals = async (userId) => {
  const snap = await getDocs(query(collection(db, 'savingsGoals'), where('userId', '==', userId)));
  return snap.docs.map((d) => d.data()).sort((a, b) => tsMillis(b.createdAt) - tsMillis(a.createdAt));
};

// ---------- 3. নিয়মিত লেনদেন (ক্লায়েন্ট-সাইডে Due শনাক্তকরণ) ----------
export const createRecurringRule = async (userId, payload) => {
  const amount = Number(payload.amount);
  if (!amount || amount <= 0) throw new Error('সঠিক টাকার পরিমাণ দিন।');
  if (!payload.nextDueDate) throw new Error('প্রথম তারিখ দিন।');
  const recId = generateTransactionId('REC');
  await setDoc(doc(db, 'recurringTransactions', recId), {
    recurringId: recId,
    userId,
    type: payload.type,
    amount,
    category: payload.category,
    categoryName: payload.categoryName,
    description: payload.description || payload.categoryName,
    frequency: payload.frequency, // daily | weekly | monthly | yearly
    nextDueDate: payload.nextDueDate,
    active: true,
    createdAt: serverTimestamp(),
  });
};

export const fetchRecurringRules = async (userId) => {
  const snap = await getDocs(query(collection(db, 'recurringTransactions'), where('userId', '==', userId)));
  return snap.docs.map((d) => d.data()).sort((a, b) => a.nextDueDate.localeCompare(b.nextDueDate));
};

export const toggleRecurringRule = (recurringId, active) =>
  updateDoc(doc(db, 'recurringTransactions', recurringId), { active });

// মাসের শেষ দিন ছাড়িয়ে না যায় (৩১ জানুয়ারি + ১ মাস = ২৮/২৯ ফেব্রুয়ারি)
export const computeNextDate = (dateStr, frequency) => {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (frequency === 'daily') return localDate(new Date(y, m - 1, d + 1));
  if (frequency === 'weekly') return localDate(new Date(y, m - 1, d + 7));
  if (frequency === 'yearly') {
    const last = new Date(y + 1, m, 0).getDate();
    return localDate(new Date(y + 1, m - 1, Math.min(d, last)));
  }
  const last = new Date(y, m + 1, 0).getDate();
  return localDate(new Date(y, m, Math.min(d, last)));
};

export const fetchDueRecurringEntries = async (userId) => {
  const today = localDate();
  const rules = await fetchRecurringRules(userId);
  return rules.filter((r) => r.active && r.nextDueDate <= today);
};

export const confirmRecurringExecution = async (userId, rule) => {
  // একই due date-এর জন্য নির্দিষ্ট ID ⇒ ডুপ্লিকেট পোস্ট হয় না
  const idempotencyKey = `REC_${rule.recurringId}_${rule.nextDueDate}`;
  try {
    await addPersonalTransaction(
      userId,
      {
        type: rule.type,
        amount: rule.amount,
        category: rule.category,
        categoryName: rule.categoryName,
        description: `${rule.description} (নিয়মিত)`,
        date: rule.nextDueDate,
        paymentMethod: 'নগদ (Cash)',
      },
      idempotencyKey
    );
  } catch (err) {
    if (err.code !== 'duplicate') throw err; // আগে পোস্ট হয়ে থাকলে শুধু তারিখ এগিয়ে দেব
  }
  await updateDoc(doc(db, 'recurringTransactions', rule.recurringId), {
    nextDueDate: computeNextDate(rule.nextDueDate, rule.frequency),
  });
};
