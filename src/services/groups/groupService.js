import { collection, doc, getDoc, getDocs, query, where, runTransaction, setDoc, updateDoc, writeBatch, serverTimestamp, limit } from 'firebase/firestore'
import { db } from '../../config/firebase'
import { AppError, DuplicateError, ensureOnline } from '../firebase/guard'
import { notify, notifyMany } from '../notifications/notificationService'
import { newId, newInviteCode } from '../../utils/id'
import { round2, toNum } from '../../utils/format'
import { scaleShares } from '../../utils/ledger'
import { todayStr, nowTimeStr } from '../../utils/dates'

export const memberKey = (gid, uid) => `${gid}_${uid}`
const memberDoc = (p, gid, role) => ({ groupId: gid, userId: p.userId, name: p.fullName || p.name || 'ব্যবহারকারী', email: p.email || '', photoURL: p.photoURL || '', role, status: 'active', joinedAt: serverTimestamp() })
const logTo = (w, gid, uid, action, ref, details) => w.set(doc(collection(db, 'activityLogs')), { groupId: gid, action, referenceId: ref || '', details: details || '', performedBy: uid, createdAt: serverTimestamp() })

// ---------- Group lifecycle ----------
export async function createGroup(profile, { name, description, photoURL }) {
  ensureOnline()
  const gid = newId('GRP')
  const code = newInviteCode()
  const b = writeBatch(db)
  b.set(doc(db, 'groups', gid), { groupId: gid, name: name.trim(), description: description || '', photoURL: photoURL || '', ownerId: profile.userId, status: 'active', inviteCode: code, createdAt: serverTimestamp(), updatedAt: serverTimestamp() })
  b.set(doc(db, 'groupMembers', memberKey(gid, profile.userId)), memberDoc(profile, gid, 'owner'))
  b.set(doc(db, 'groupInvitations', code), { type: 'code', code, groupId: gid, groupName: name.trim(), ownerId: profile.userId, active: true, createdAt: serverTimestamp() })
  logTo(b, gid, profile.userId, 'GROUP_CREATED', gid, name.trim())
  await b.commit()
  return gid
}
export async function updateGroup(gid, changes) {
  ensureOnline()
  await updateDoc(doc(db, 'groups', gid), { ...changes, updatedAt: serverTimestamp() })
}

// ---------- Joining ----------
export async function lookupInvite(code) {
  const snap = await getDoc(doc(db, 'groupInvitations', String(code).trim().toUpperCase()))
  if (!snap.exists() || snap.data().type !== 'code' || snap.data().active === false) throw new AppError('ভুল Invite Code! কোনো গ্রুপ পাওয়া যায়নি।')
  return snap.data()
}
export async function requestJoin(profile, code) {
  ensureOnline()
  const inv = await lookupInvite(code)
  const mem = await getDoc(doc(db, 'groupMembers', memberKey(inv.groupId, profile.userId)))
  if (mem.exists() && mem.data().status === 'active') throw new AppError('আপনি ইতিমধ্যে এই গ্রুপের সদস্য।')
  const ref = doc(db, 'groupJoinRequests', memberKey(inv.groupId, profile.userId))
  const ex = await getDoc(ref)
  if (ex.exists() && ex.data().status === 'pending') throw new AppError('আপনার অনুরোধ ইতিমধ্যে অপেক্ষমাণ আছে।')
  await setDoc(ref, { requestId: ref.id, groupId: inv.groupId, groupName: inv.groupName, userId: profile.userId, name: profile.fullName || '', email: profile.email || '', photoURL: profile.photoURL || '', status: 'pending', createdAt: serverTimestamp() })
  await notify(profile.userId, inv.ownerId, { type: 'join_request', title: 'নতুন Join Request', message: `${profile.fullName || 'একজন ব্যবহারকারী'} "${inv.groupName}" গ্রুপে যুক্ত হতে চান।`, link: `/groups/${inv.groupId}`, groupId: inv.groupId })
  return inv
}
export async function reviewJoinRequest(admin, req, approve, memberIds = []) {
  ensureOnline()
  const b = writeBatch(db)
  if (approve) b.set(doc(db, 'groupMembers', memberKey(req.groupId, req.userId)), { groupId: req.groupId, userId: req.userId, name: req.name || 'সদস্য', email: req.email || '', photoURL: req.photoURL || '', role: 'member', status: 'active', joinedAt: serverTimestamp() }, { merge: true })
  b.update(doc(db, 'groupJoinRequests', req.id), { status: approve ? 'approved' : 'rejected', reviewedBy: admin.userId, reviewedAt: serverTimestamp() })
  logTo(b, req.groupId, admin.userId, approve ? 'JOIN_APPROVED' : 'JOIN_REJECTED', req.userId, req.name)
  await b.commit()
  await notify(admin.userId, req.userId, { type: approve ? 'request_accepted' : 'request_rejected', title: approve ? 'Join Request গৃহীত' : 'Join Request প্রত্যাখ্যাত', message: `"${req.groupName}" গ্রুপে আপনার অনুরোধ ${approve ? 'গ্রহণ করা হয়েছে।' : 'গ্রহণ করা হয়নি।'}`, link: `/groups/${req.groupId}`, groupId: req.groupId })
  if (approve) await notifyMany(admin.userId, memberIds, { type: 'member_joined', title: 'নতুন সদস্য', message: `${req.name} "${req.groupName}" গ্রুপে যুক্ত হয়েছেন।`, link: `/groups/${req.groupId}`, groupId: req.groupId })
}

// ---------- Invitations by email ----------
export async function findUserByEmail(email) {
  const snap = await getDocs(query(collection(db, 'users'), where('email', '==', email.trim().toLowerCase()), limit(1)))
  if (snap.empty) {
    const alt = await getDocs(query(collection(db, 'users'), where('email', '==', email.trim()), limit(1)))
    if (alt.empty) throw new AppError('এই ইমেইলে কোনো ব্যবহারকারী পাওয়া যায়নি। আগে তাকে অ্যাপে রেজিস্টার করতে বলুন বা Invite Link পাঠান।')
    return alt.docs[0].data()
  }
  return snap.docs[0].data()
}
export async function inviteUser(admin, group, target) {
  ensureOnline()
  const mem = await getDoc(doc(db, 'groupMembers', memberKey(group.id, target.userId)))
  if (mem.exists() && mem.data().status === 'active') throw new AppError('এই ব্যবহারকারী ইতিমধ্যে সদস্য।')
  const ref = doc(db, 'groupInvitations', memberKey(group.id, target.userId))
  const ex = await getDoc(ref)
  if (ex.exists() && ex.data().status === 'pending') throw new AppError('আমন্ত্রণ ইতিমধ্যে পাঠানো হয়েছে।')
  if (ex.exists()) await updateDoc(ref, { status: 'pending', respondedAt: null })
  else await setDoc(ref, { type: 'user', groupId: group.id, groupName: group.name, inviteeId: target.userId, inviteeEmail: target.email, invitedBy: admin.userId, status: 'pending', createdAt: serverTimestamp() })
  await notify(admin.userId, target.userId, { type: 'group_invite', title: 'গ্রুপ আমন্ত্রণ', message: `"${group.name}" গ্রুপে যুক্ত হওয়ার আমন্ত্রণ এসেছে।`, link: '/groups', groupId: group.id })
}
export async function respondInvitation(profile, inv, accept) {
  ensureOnline()
  const b = writeBatch(db)
  if (accept) b.set(doc(db, 'groupMembers', memberKey(inv.groupId, profile.userId)), memberDoc(profile, inv.groupId, 'member'), { merge: true })
  b.update(doc(db, 'groupInvitations', inv.id), { status: accept ? 'accepted' : 'declined', respondedAt: serverTimestamp() })
  await b.commit()
  if (accept) await notify(profile.userId, inv.invitedBy, { type: 'member_joined', title: 'নতুন সদস্য', message: `${profile.fullName} "${inv.groupName}" গ্রুপে যুক্ত হয়েছেন।`, link: `/groups/${inv.groupId}`, groupId: inv.groupId })
}

// ---------- Members (history is never touched) ----------
export async function leaveGroup(profile, gid) {
  ensureOnline()
  await updateDoc(doc(db, 'groupMembers', memberKey(gid, profile.userId)), { status: 'left', leftAt: serverTimestamp() })
}
export async function removeMember(admin, m) {
  ensureOnline()
  await updateDoc(doc(db, 'groupMembers', memberKey(m.groupId, m.userId)), { status: 'removed', removedAt: serverTimestamp(), removedBy: admin.userId })
}
export async function setMemberRole(m, role) {
  ensureOnline()
  await updateDoc(doc(db, 'groupMembers', memberKey(m.groupId, m.userId)), { role })
}

// ---------- Append-only ledger ----------
async function post(ctx, entry, key, { pre, post: after } = {}) {
  ensureOnline()
  const ref = doc(db, 'groupTransactions', key)
  await runTransaction(db, async (tx) => {
    if ((await tx.get(ref)).exists()) throw new DuplicateError()
    if (pre) await pre(tx)
    tx.set(ref, { ...entry, transactionId: key, groupId: ctx.group.id, createdBy: ctx.profile.userId, createdMs: Date.now(), createdAt: serverTimestamp(), date: entry.date || todayStr(), time: entry.time || nowTimeStr() })
    if (after) after(tx)
    logTo(tx, ctx.group.id, ctx.profile.userId, `LEDGER_${entry.type.toUpperCase()}`, key, `${entry.description || ''} ${entry.amount}`.trim())
  })
  return key
}
const others = (ctx) => ctx.members.filter((m) => m.status === 'active').map((m) => m.userId)

export async function addDeposit(ctx, f, key) {
  const amount = round2(toNum(f.amount))
  if (!(amount > 0)) throw new AppError('Invalid Amount')
  await post(ctx, { type: 'deposit', amount, paidBy: f.paidBy, category: 'fund', description: f.description || 'ফান্ডে জমা', paymentMethod: f.paymentMethod || 'Cash', reference: f.reference || '', note: f.note || '', receiptUrl: f.receiptUrl || '', date: f.date, time: f.time }, key)
  await notifyMany(ctx.profile.userId, others(ctx), { type: 'deposit', title: 'নতুন জমা', message: `"${ctx.group.name}": ${f.description || 'ফান্ডে জমা'}`, link: `/groups/${ctx.group.id}`, groupId: ctx.group.id })
}
export async function addExpense(ctx, f, key) {
  const amount = round2(toNum(f.amount))
  if (!(amount > 0)) throw new AppError('Invalid Amount')
  const sum = round2(Object.values(f.shares || {}).reduce((a, v) => a + toNum(v), 0))
  if (!Object.keys(f.shares || {}).length || Math.abs(sum - amount) > 0.01) throw new AppError('ভাগের যোগফল মোট খরচের সমান হতে হবে।')
  await post(ctx, { type: 'expense', amount, paidBy: f.paidBy, category: f.category || 'other_expense', categoryName: f.categoryName || '', description: f.description || 'গ্রুপ খরচ', shares: f.shares, splitMode: f.splitMode, useGroupPool: f.useGroupPool !== false, paymentMethod: f.paymentMethod || 'Cash', reference: f.reference || '', note: f.note || '', receiptUrl: f.receiptUrl || '', date: f.date, time: f.time }, key)
  await notifyMany(ctx.profile.userId, others(ctx), { type: 'expense', title: 'নতুন গ্রুপ খরচ', message: `"${ctx.group.name}": ${f.description || 'গ্রুপ খরচ'}`, link: `/groups/${ctx.group.id}`, groupId: ctx.group.id })
}
export async function addSettlement(ctx, f, key) {
  const amount = round2(toNum(f.amount))
  if (!(amount > 0)) throw new AppError('Invalid Amount')
  if (!f.toUid || f.toUid === f.paidBy) throw new AppError('ভিন্ন সদস্য নির্বাচন করুন।')
  await post(ctx, { type: 'settlement', amount, paidBy: f.paidBy, toUid: f.toUid, description: 'Settlement', paymentMethod: f.paymentMethod || 'Cash', reference: f.reference || '', note: f.note || '', receiptUrl: f.receiptUrl || '', date: f.date, time: f.time }, key, {
    post: (tx) => tx.set(doc(db, 'groupSettlements', key), { settlementId: key, groupId: ctx.group.id, paidBy: f.paidBy, receivedBy: f.toUid, amount, note: f.note || '', reference: f.reference || '', createdBy: ctx.profile.userId, createdAt: serverTimestamp() }),
  })
  await notifyMany(ctx.profile.userId, [f.paidBy, f.toUid], { type: 'settlement', title: 'Settlement সম্পন্ন', message: `"${ctx.group.name}" গ্রুপে একটি Settlement রেকর্ড হয়েছে।`, link: `/groups/${ctx.group.id}`, groupId: ctx.group.id })
}
// Reversal replaces delete. The deterministic key makes a second reversal of the same entry impossible.
export async function reverseEntry(ctx, original, reason) {
  if (!reason.trim()) throw new AppError('বাতিলের কারণ লিখুন।')
  const key = `REV_${original.id}`
  await post(ctx, { type: 'reversal', reversalOf: original.id, amount: original.amount, paidBy: original.paidBy, description: `Reversal: ${reason.trim()}`, reason: reason.trim() }, key, {
    post: (tx) => tx.set(doc(db, 'groupReversals', key), { reversalId: key, groupId: ctx.group.id, originalTransactionId: original.id, originalAmount: original.amount, originalType: original.type, reason: reason.trim(), reversedBy: ctx.profile.userId, createdAt: serverTimestamp() }),
  })
}

// ---------- Edit requests ----------
export async function submitEditRequest(ctx, eff, proposed, reason) {
  ensureOnline()
  const amount = round2(toNum(proposed.amount))
  if (!(amount > 0)) throw new AppError('Invalid Amount')
  if (!reason.trim()) throw new AppError('সংশোধনের কারণ লিখুন।')
  const id = newId('EDR')
  await setDoc(doc(db, 'groupEditRequests', id), { requestId: id, groupId: ctx.group.id, transactionId: eff.id, requestedBy: ctx.profile.userId, requestedByName: ctx.profile.fullName || '', reason: reason.trim(), oldData: { amount: eff.amount, description: eff.description || '' }, proposedData: { amount, description: proposed.description || '' }, status: 'pending', createdAt: serverTimestamp() })
  const admins = ctx.members.filter((m) => m.status === 'active' && ['owner', 'admin'].includes(m.role)).map((m) => m.userId)
  await notifyMany(ctx.profile.userId, admins, { type: 'edit_request', title: 'এডিট অনুরোধ', message: `"${ctx.group.name}" গ্রুপে একটি লেনদেন সংশোধনের অনুরোধ এসেছে।`, link: `/groups/${ctx.group.id}`, groupId: ctx.group.id })
}
export async function reviewEditRequest(ctx, req, eff, approve, note = '') {
  ensureOnline()
  const reqRef = doc(db, 'groupEditRequests', req.id)
  const patch = { status: approve ? 'approved' : 'rejected', reviewedBy: ctx.profile.userId, reviewedAt: serverTimestamp(), reviewNote: note }
  if (!approve) {
    const b = writeBatch(db)
    b.update(reqRef, patch)
    logTo(b, ctx.group.id, ctx.profile.userId, 'EDIT_REJECTED', req.id, note)
    await b.commit()
  } else {
    if (!eff) throw new AppError('মূল লেনদেন পাওয়া যায়নি বা বাতিল করা হয়েছে।')
    const amount = round2(toNum(req.proposedData.amount))
    const newData = { amount, description: req.proposedData.description || '' }
    if (eff.type === 'expense') newData.shares = scaleShares(eff.shares, amount)
    await post(ctx, { type: 'revision', revisionOf: eff.id, requestId: req.id, amount, newData, description: `Edit: ${req.reason}`, reason: req.reason, previous: { amount: eff.amount, description: eff.description || '' }, requestedBy: req.requestedBy, approvedBy: ctx.profile.userId }, `REVN_${req.id}`, {
      pre: async (tx) => { if ((await tx.get(reqRef)).data()?.status !== 'pending') throw new AppError('অনুরোধটি ইতিমধ্যে নিষ্পন্ন হয়েছে।') },
      post: (tx) => tx.update(reqRef, patch),
    })
  }
  await notify(ctx.profile.userId, req.requestedBy, { type: approve ? 'edit_approved' : 'edit_rejected', title: approve ? 'এডিট অনুরোধ অনুমোদিত' : 'এডিট অনুরোধ প্রত্যাখ্যাত', message: `"${ctx.group.name}" গ্রুপে আপনার অনুরোধ ${approve ? 'অনুমোদিত হয়েছে।' : 'প্রত্যাখ্যাত হয়েছে।'}`, link: `/groups/${ctx.group.id}`, groupId: ctx.group.id })
}
