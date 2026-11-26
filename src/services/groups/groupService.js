import {
  collection, doc, runTransaction, serverTimestamp, query, where, getDocs, getDoc, updateDoc,
} from 'firebase/firestore';
import { db } from '../../config/firebase';
import { generateTransactionId, localDate, round2, tsMillis } from '../../utils/formatters';
import { notifyMany } from '../notifications/notificationService';

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // বিভ্রান্তিকর অক্ষর (0/O, 1/I) বাদ
const generateInviteCode = () =>
  Array.from({ length: 6 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join('');

const memberDocId = (groupId, userId) => `${groupId}_${userId}`;
const byCreatedDesc = (a, b) => tsMillis(b.createdAt) - tsMillis(a.createdAt);

/** ১. নতুন গ্রুপ তৈরি; নির্মাতা Owner হন; ৬ অক্ষরের Invite Code নিবন্ধিত হয় */
export const createGroup = async (userProfile, { name, description, photoURL }) => {
  if (!name?.trim()) throw new Error('গ্রুপের নাম দিন।');
  const groupId = generateTransactionId('GRP');
  const groupRef = doc(db, 'groups', groupId);
  const memberRef = doc(db, 'groupMembers', memberDocId(groupId, userProfile.userId));

  for (let attempt = 0; attempt < 5; attempt++) {
    const inviteCode = generateInviteCode();
    const inviteRef = doc(db, 'groupInvites', inviteCode);
    try {
      await runTransaction(db, async (tx) => {
        const existing = await tx.get(inviteRef);
        if (existing.exists()) {
          const e = new Error('code-collision');
          e.code = 'code-collision';
          throw e;
        }
        tx.set(groupRef, {
          groupId,
          name: name.trim(),
          description: description || '',
          photoURL: photoURL || '',
          inviteCode,
          ownerId: userProfile.userId,
          status: 'active',
          createdAt: serverTimestamp(),
        });
        tx.set(inviteRef, { code: inviteCode, groupId, groupName: name.trim(), createdAt: serverTimestamp() });
        tx.set(memberRef, {
          groupId,
          userId: userProfile.userId,
          name: userProfile.fullName,
          email: userProfile.email,
          photoURL: userProfile.photoURL || '',
          role: 'owner',
          status: 'active',
          joinedAt: serverTimestamp(),
        });
      });
      return { groupId, inviteCode };
    } catch (err) {
      if (err.code !== 'code-collision') throw err;
    }
  }
  throw new Error('ইনভাইট কোড তৈরি করা যায়নি। আবার চেষ্টা করুন।');
};

/** ২. Invite Code দিয়ে জয়েন */
export const joinGroupByCode = async (userProfile, code) => {
  const cleanCode = code.trim().toUpperCase();
  if (cleanCode.length !== 6) throw new Error('ইনভাইট কোড ৬ অক্ষরের হতে হবে।');

  const inviteSnap = await getDoc(doc(db, 'groupInvites', cleanCode));
  if (!inviteSnap.exists()) throw new Error('ভুল ইনভাইট কোড! কোনো গ্রুপ পাওয়া যায়নি।');
  const { groupId } = inviteSnap.data();

  const memberRef = doc(db, 'groupMembers', memberDocId(groupId, userProfile.userId));
  const existing = await getDoc(memberRef);

  if (existing.exists()) {
    const status = existing.data().status;
    if (status === 'active') throw new Error('আপনি ইতিমধ্যে এই গ্রুপের সদস্য।');
    if (status === 'removed') throw new Error('আপনাকে এই গ্রুপ থেকে সরানো হয়েছে। এডমিনের সাথে যোগাযোগ করুন।');
    // 'left' → আবার যুক্ত হওয়া (রোল অপরিবর্তিত থাকে)
    await updateDoc(memberRef, {
      status: 'active',
      joinedAt: serverTimestamp(),
      name: userProfile.fullName,
      photoURL: userProfile.photoURL || '',
    });
  } else {
    await runTransaction(db, async (tx) => {
      tx.set(memberRef, {
        groupId,
        userId: userProfile.userId,
        name: userProfile.fullName,
        email: userProfile.email,
        photoURL: userProfile.photoURL || '',
        role: 'member',
        status: 'active',
        joinCode: cleanCode,
        joinedAt: serverTimestamp(),
      });
    });
  }
  return groupId;
};

const logRef = () => doc(db, 'activityLogs', generateTransactionId('LOG'));

/** ৩. স্থায়ী গ্রুপ লেনদেন (Deposit / Expense + Split) */
export const addGroupTransaction = async (groupId, currentUserId, payload, { idempotencyKey, notifyIds = [] } = {}) => {
  const amount = Number(payload.amount);
  if (!amount || amount <= 0) throw new Error('সঠিক টাকার পরিমাণ দিন।');
  if (!['deposit', 'expense'].includes(payload.type)) throw new Error('লেনদেনের ধরন সঠিক নয়।');

  if (payload.type === 'expense') {
    const sum = Object.values(payload.shares || {}).reduce((s, v) => s + (Number(v) || 0), 0);
    if (!Object.keys(payload.shares || {}).length || Math.abs(sum - amount) > 0.02) {
      throw new Error('সদস্যদের অংশের যোগফল মোট খরচের সমান হতে হবে।');
    }
  }

  const txId = idempotencyKey || generateTransactionId(payload.type === 'deposit' ? 'GDEP' : 'GEXP');
  const txRef = doc(db, 'groupTransactions', txId);
  const lRef = logRef();

  await runTransaction(db, async (tx) => {
    const existing = await tx.get(txRef);
    if (existing.exists()) throw new Error('এই লেনদেনটি ইতিমধ্যে সংরক্ষিত হয়েছে (Duplicate)।');

    tx.set(txRef, {
      transactionId: txId,
      groupId,
      type: payload.type,
      amount,
      category: payload.category || (payload.type === 'deposit' ? 'ফান্ড জমা' : 'গ্রুপ খরচ'),
      description: payload.description,
      paidBy: payload.paidBy,
      paymentSource: payload.type === 'deposit' ? 'shared_pool' : payload.paymentSource || 'out_of_pocket',
      splitMode: payload.splitMode || 'equal',
      shares: payload.type === 'deposit' ? {} : payload.shares || {},
      date: payload.date,
      time: payload.time || '',
      paymentMethod: payload.paymentMethod || 'নগদ (Cash)',
      receiptUrl: payload.receiptUrl || '',
      note: payload.note || '',
      status: 'active',
      editHistory: [],
      createdBy: currentUserId,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    tx.set(lRef, {
      groupId,
      action: `NEW_${payload.type.toUpperCase()}`,
      transactionId: txId,
      performedBy: currentUserId,
      details: `${payload.description} - ৳${amount}`,
      createdAt: serverTimestamp(),
    });
  });

  notifyMany(notifyIds.filter((id) => id !== currentUserId), {
    type: 'group',
    title: payload.type === 'deposit' ? 'গ্রুপে নতুন ফান্ড জমা' : 'গ্রুপে নতুন খরচ',
    message: `${payload.description} — ৳${amount}`,
    link: `/groups/${groupId}`,
  });
  return txId;
};

/** ৪. সদস্যদের মধ্যে স্থায়ী সেটেলমেন্ট */
export const recordGroupSettlement = async (groupId, currentUserId, { paidBy, receivedBy, amount, note }) => {
  const settleAmt = Number(amount);
  if (!settleAmt || settleAmt <= 0) throw new Error('সঠিক পরিমাণ দিন।');
  if (paidBy === receivedBy) throw new Error('একই ব্যক্তির মধ্যে সেটেলমেন্ট হবে না।');

  const settleId = generateTransactionId('GSET');
  const settleRef = doc(db, 'groupSettlements', settleId);
  const lRef = logRef();

  await runTransaction(db, async (tx) => {
    tx.set(settleRef, {
      settlementId: settleId,
      groupId,
      paidBy,
      receivedBy,
      amount: settleAmt,
      date: localDate(),
      note: note || 'সদস্যদের পারস্পরিক হিসাব নিষ্পত্তি',
      createdBy: currentUserId,
      createdAt: serverTimestamp(),
    });
    tx.set(lRef, {
      groupId,
      action: 'SETTLEMENT',
      transactionId: settleId,
      performedBy: currentUserId,
      details: `Settlement ৳${settleAmt}`,
      createdAt: serverTimestamp(),
    });
  });

  notifyMany([paidBy, receivedBy].filter((id) => id !== currentUserId), {
    type: 'group',
    title: 'হিসাব নিষ্পত্তি রেকর্ড হয়েছে',
    message: `৳${settleAmt} পরিশোধ রেকর্ড করা হয়েছে।`,
    link: `/groups/${groupId}`,
  });
  return settleId;
};

/** ৫. এডিট অনুরোধ (অনুমোদন সাপেক্ষ) */
export const submitGroupEditRequest = async (groupId, userId, txData, proposed, reason, notifyIds = []) => {
  const newAmount = Number(proposed.amount);
  if (!newAmount || newAmount <= 0) throw new Error('সঠিক টাকার পরিমাণ দিন।');
  if (!proposed.description?.trim()) throw new Error('বিবরণ দিন।');
  if (!reason?.trim()) throw new Error('সংশোধনের কারণ লিখুন।');
  if (txData.status === 'reversed') throw new Error('রিভার্স করা লেনদেন এডিট করা যাবে না।');

  const reqId = generateTransactionId('EDREQ');
  await runTransaction(db, async (tx) => {
    tx.set(doc(db, 'groupEditRequests', reqId), {
      requestId: reqId,
      groupId,
      transactionId: txData.transactionId,
      requestedBy: userId,
      reason: reason.trim(),
      oldData: { amount: txData.amount, description: txData.description },
      proposedData: { amount: newAmount, description: proposed.description.trim() },
      status: 'pending',
      createdAt: serverTimestamp(),
    });
  });

  notifyMany(notifyIds.filter((id) => id !== userId), {
    type: 'group',
    title: 'নতুন এডিট অনুরোধ',
    message: `"${txData.description}" লেনদেন সংশোধনের অনুরোধ এসেছে।`,
    link: `/groups/${groupId}`,
  });
  return reqId;
};

/** ৬. এডিট অনুমোদন: পুরনো ও নতুন মান editHistory-তে সংরক্ষিত; খরচের অংশ (shares) আনুপাতিক হারে সমন্বয় */
export const approveGroupEditRequest = async (requestId, approverId) => {
  const reqRef = doc(db, 'groupEditRequests', requestId);
  let requesterId = null;
  let groupId = null;

  await runTransaction(db, async (tx) => {
    const reqSnap = await tx.get(reqRef);
    if (!reqSnap.exists()) throw new Error('অনুরোধ পাওয়া যায়নি।');
    const req = reqSnap.data();
    if (req.status !== 'pending') throw new Error('অনুরোধটি ইতিমধ্যে নিষ্পন্ন হয়েছে।');
    requesterId = req.requestedBy;
    groupId = req.groupId;

    const txRef = doc(db, 'groupTransactions', req.transactionId);
    const txSnap = await tx.get(txRef);
    if (!txSnap.exists()) throw new Error('মূল লেনদেন পাওয়া যায়নি।');
    const oldTx = txSnap.data();
    if (oldTx.status === 'reversed') throw new Error('লেনদেনটি ইতিমধ্যে রিভার্স করা হয়েছে।');

    const newAmount = Number(req.proposedData.amount);
    let newShares = oldTx.shares || {};
    if (oldTx.type === 'expense' && oldTx.amount > 0 && newAmount !== oldTx.amount) {
      const ids = Object.keys(newShares);
      const factor = newAmount / oldTx.amount;
      const scaled = {};
      let used = 0;
      ids.forEach((id) => {
        scaled[id] = round2((Number(newShares[id]) || 0) * factor);
        used += scaled[id];
      });
      if (ids.length) scaled[ids[0]] = round2(scaled[ids[0]] + (newAmount - used)); // রাউন্ডিং ঠিক করা
      newShares = scaled;
    }

    const auditEntry = {
      editedBy: req.requestedBy,
      approvedBy: approverId,
      reason: req.reason,
      previousAmount: oldTx.amount,
      newAmount,
      previousDescription: oldTx.description,
      newDescription: req.proposedData.description,
      approvedAt: new Date().toISOString(),
    };

    tx.update(txRef, {
      amount: newAmount,
      description: req.proposedData.description,
      shares: newShares,
      editHistory: [...(oldTx.editHistory || []), auditEntry],
      updatedAt: serverTimestamp(),
    });
    tx.update(reqRef, { status: 'approved', approvedBy: approverId, reviewedAt: serverTimestamp() });
    tx.set(logRef(), {
      groupId: req.groupId,
      action: 'EDIT_APPROVED',
      transactionId: req.transactionId,
      performedBy: approverId,
      details: `৳${oldTx.amount} → ৳${newAmount}: ${req.reason}`,
      createdAt: serverTimestamp(),
    });
  });

  notifyMany([requesterId].filter((id) => id && id !== approverId), {
    type: 'group',
    title: 'এডিট অনুরোধ অনুমোদিত',
    message: 'আপনার সংশোধনের অনুরোধ অনুমোদিত হয়েছে।',
    link: `/groups/${groupId}`,
  });
};

export const rejectGroupEditRequest = async (requestId, approverId) => {
  const reqRef = doc(db, 'groupEditRequests', requestId);
  const snap = await getDoc(reqRef);
  if (!snap.exists() || snap.data().status !== 'pending') throw new Error('অনুরোধটি ইতিমধ্যে নিষ্পন্ন হয়েছে।');
  await updateDoc(reqRef, { status: 'rejected', approvedBy: approverId, reviewedAt: serverTimestamp() });
  notifyMany([snap.data().requestedBy].filter((id) => id !== approverId), {
    type: 'group',
    title: 'এডিট অনুরোধ বাতিল',
    message: 'আপনার সংশোধনের অনুরোধ গ্রহণ করা হয়নি।',
    link: `/groups/${snap.data().groupId}`,
  });
};

/** ৭. রিভার্স (হার্ড ডিলিটের বদলে): মূল রেকর্ড থাকে, বিপরীত এন্ট্রি তৈরি হয় */
export const reverseGroupTransaction = async (groupId, transactionId, adminUserId, reason) => {
  if (!reason?.trim()) throw new Error('রিভার্সের কারণ লিখুন।');
  const txRef = doc(db, 'groupTransactions', transactionId);
  const revId = generateTransactionId('GREV');
  const revRef = doc(db, 'groupReversals', revId);
  let creator = null;

  await runTransaction(db, async (tx) => {
    const txSnap = await tx.get(txRef);
    if (!txSnap.exists()) throw new Error('লেনদেন পাওয়া যায়নি।');
    const orig = txSnap.data();
    if (orig.status === 'reversed') throw new Error('এই লেনদেনটি ইতিমধ্যে রিভার্স করা হয়েছে।');
    creator = orig.createdBy;

    tx.update(txRef, {
      status: 'reversed',
      reversedBy: adminUserId,
      reversalId: revId,
      reversalReason: reason.trim(),
      updatedAt: serverTimestamp(),
    });
    tx.set(revRef, {
      reversalId: revId,
      groupId,
      originalTransactionId: transactionId,
      originalAmount: orig.amount,
      originalType: orig.type,
      reason: reason.trim(),
      reversedBy: adminUserId,
      createdAt: serverTimestamp(),
    });
    tx.set(logRef(), {
      groupId,
      action: 'TRANSACTION_REVERSED',
      transactionId,
      performedBy: adminUserId,
      details: `Reversed ${transactionId}: ${reason.trim()}`,
      createdAt: serverTimestamp(),
    });
  });

  notifyMany([creator].filter((id) => id && id !== adminUserId), {
    type: 'group',
    title: 'লেনদেন রিভার্স করা হয়েছে',
    message: `কারণ: ${reason.trim()}`,
    link: `/groups/${groupId}`,
  });
};

// ---------- সদস্য ব্যবস্থাপনা ----------
export const setMemberRole = (groupId, userId, role) =>
  updateDoc(doc(db, 'groupMembers', memberDocId(groupId, userId)), { role });

export const removeGroupMember = (groupId, userId) =>
  updateDoc(doc(db, 'groupMembers', memberDocId(groupId, userId)), { status: 'removed', removedAt: serverTimestamp() });

export const leaveGroup = (groupId, userId) =>
  updateDoc(doc(db, 'groupMembers', memberDocId(groupId, userId)), { status: 'left', leftAt: serverTimestamp() });

// ---------- পড়ার ফাংশন ----------
export const fetchUserGroups = async (userId) => {
  const memSnap = await getDocs(
    query(collection(db, 'groupMembers'), where('userId', '==', userId), where('status', '==', 'active'))
  );
  const groups = await Promise.all(
    memSnap.docs.map(async (d) => {
      const gSnap = await getDoc(doc(db, 'groups', d.data().groupId));
      return gSnap.exists() ? { id: gSnap.id, ...gSnap.data(), myRole: d.data().role } : null;
    })
  );
  return groups.filter(Boolean).sort(byCreatedDesc);
};

export const fetchGroupDetailsData = async (groupId, userId) => {
  const membersSnap = await getDocs(query(collection(db, 'groupMembers'), where('groupId', '==', groupId)));
  const members = membersSnap.docs.map((d) => d.data());
  if (!members.some((m) => m.userId === userId && m.status === 'active')) {
    return { notMember: true, group: null, members: [], transactions: [], settlements: [], pendingEdits: [], logs: [] };
  }

  const [groupSnap, txSnap, settleSnap, editSnap, logSnap] = await Promise.all([
    getDoc(doc(db, 'groups', groupId)),
    getDocs(query(collection(db, 'groupTransactions'), where('groupId', '==', groupId))),
    getDocs(query(collection(db, 'groupSettlements'), where('groupId', '==', groupId))),
    getDocs(
      query(collection(db, 'groupEditRequests'), where('groupId', '==', groupId), where('status', '==', 'pending'))
    ),
    getDocs(query(collection(db, 'activityLogs'), where('groupId', '==', groupId))),
  ]);

  return {
    notMember: false,
    group: groupSnap.exists() ? { id: groupSnap.id, ...groupSnap.data() } : null,
    members,
    transactions: txSnap.docs.map((d) => d.data()).sort((a, b) => (b.date || '').localeCompare(a.date || '') || byCreatedDesc(a, b)),
    settlements: settleSnap.docs.map((d) => d.data()).sort(byCreatedDesc),
    pendingEdits: editSnap.docs.map((d) => d.data()).sort(byCreatedDesc),
    logs: logSnap.docs.map((d) => d.data()).sort(byCreatedDesc).slice(0, 50),
  };
};
