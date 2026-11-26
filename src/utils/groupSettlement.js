import { round2 } from './formatters';

/**
 * Shared Group Balance ও সদস্যভিত্তিক Net Position হিসাব।
 * Net Position = (জমা + নিজের পকেট থেকে খরচ) − নির্ধারিত খরচের অংশ + দেওয়া সেটেলমেন্ট − পাওয়া সেটেলমেন্ট
 * (+) = পাবেন, (−) = দিতে হবে। Reversed লেনদেন হিসাবে ধরা হয় না।
 */
export const calculateGroupLedger = (members = [], transactions = [], settlements = []) => {
  let sharedGroupBalance = 0;
  let totalDeposits = 0;
  let totalExpenses = 0;
  const memberStats = {};

  members.forEach((m) => {
    memberStats[m.userId] = {
      userId: m.userId,
      name: m.name,
      photoURL: m.photoURL || '',
      role: m.role,
      status: m.status,
      totalDeposited: 0,
      outOfPocketPaid: 0,
      assignedExpenseShare: 0,
      settlementPaid: 0,
      settlementReceived: 0,
      netPosition: 0,
    };
  });

  transactions.forEach((tx) => {
    if (tx.status === 'reversed') return;
    const amount = Number(tx.amount) || 0;

    if (tx.type === 'deposit') {
      sharedGroupBalance += amount;
      totalDeposits += amount;
      if (memberStats[tx.paidBy]) memberStats[tx.paidBy].totalDeposited += amount;
    } else if (tx.type === 'expense') {
      totalExpenses += amount;
      if (tx.paymentSource === 'shared_pool') {
        sharedGroupBalance -= amount;
      } else if (memberStats[tx.paidBy]) {
        memberStats[tx.paidBy].outOfPocketPaid += amount;
      }
      if (tx.shares && typeof tx.shares === 'object') {
        Object.entries(tx.shares).forEach(([uid, share]) => {
          if (memberStats[uid]) memberStats[uid].assignedExpenseShare += Number(share) || 0;
        });
      }
    }
  });

  settlements.forEach((st) => {
    const amt = Number(st.amount) || 0;
    if (memberStats[st.paidBy]) memberStats[st.paidBy].settlementPaid += amt;
    if (memberStats[st.receivedBy]) memberStats[st.receivedBy].settlementReceived += amt;
  });

  Object.values(memberStats).forEach((m) => {
    const contributed = m.totalDeposited + m.outOfPocketPaid;
    m.netPosition = round2(contributed - m.assignedExpenseShare + m.settlementPaid - m.settlementReceived);
  });

  // কে কাকে দেবে — সরলীকৃত সেটেলমেন্ট জোড়া
  const debtors = Object.values(memberStats)
    .filter((m) => m.netPosition < -0.01)
    .map((m) => ({ ...m, remaining: Math.abs(m.netPosition) }))
    .sort((a, b) => b.remaining - a.remaining);
  const creditors = Object.values(memberStats)
    .filter((m) => m.netPosition > 0.01)
    .map((m) => ({ ...m, remaining: m.netPosition }))
    .sort((a, b) => b.remaining - a.remaining);

  const suggestedSettlements = [];
  let i = 0;
  let j = 0;
  while (i < debtors.length && j < creditors.length) {
    const payAmount = Math.min(debtors[i].remaining, creditors[j].remaining);
    if (payAmount > 0.01) {
      suggestedSettlements.push({
        fromUserId: debtors[i].userId,
        fromName: debtors[i].name,
        toUserId: creditors[j].userId,
        toName: creditors[j].name,
        amount: round2(payAmount),
      });
    }
    debtors[i].remaining -= payAmount;
    creditors[j].remaining -= payAmount;
    if (debtors[i].remaining < 0.01) i++;
    if (creditors[j].remaining < 0.01) j++;
  }

  return {
    sharedGroupBalance: round2(sharedGroupBalance),
    totalDeposits: round2(totalDeposits),
    totalExpenses: round2(totalExpenses),
    memberStats: Object.values(memberStats),
    suggestedSettlements,
  };
};

/** মোট টাকাকে সমানভাবে ভাগ (পয়সার ভগ্নাংশ প্রথম জনের ভাগে যোগ হয়, যাতে যোগফল ঠিক থাকে) */
export const splitEqually = (total, ids) => {
  const shares = {};
  if (!ids.length) return shares;
  const per = Math.floor((total * 100) / ids.length) / 100;
  let used = 0;
  ids.forEach((id) => {
    shares[id] = per;
    used += per;
  });
  shares[ids[0]] = round2(shares[ids[0]] + (total - used));
  return shares;
};
