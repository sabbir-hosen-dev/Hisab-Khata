import { doc, runTransaction, writeBatch, serverTimestamp } from 'firebase/firestore'
import { db } from '../../config/firebase'
import { AppError, DuplicateError, ensureOnline } from '../firebase/guard'
import { newId } from '../../utils/id'
import { round2, toNum } from '../../utils/format'

const COL = 'personalTransactions'
const validAmount = (v) => {
  const a = round2(toNum(v))
  if (!(a > 0)) throw new AppError('Invalid Amount: সঠিক টাকার পরিমাণ দিন।')
  return a
}
const body = (p, amount) => ({
  type: p.type, amount, category: p.category, categoryName: p.categoryName || '', description: p.description || p.categoryName || '',
  source: p.source || '', date: p.date, time: p.time || '', paymentMethod: p.paymentMethod || 'Cash',
  reference: p.reference || '', note: p.note || '', receiptUrl: p.receiptUrl || '',
})

// `key` is an idempotency key: the same key can never create two transactions.
export async function addPersonalTransaction(userId, p, key) {
  ensureOnline()
  const amount = validAmount(p.amount)
  const id = key || newId(p.type === 'income' ? 'INC' : 'EXP')
  const ref = doc(db, COL, id)
  await runTransaction(db, async (tx) => {
    if ((await tx.get(ref)).exists()) throw new DuplicateError()
    tx.set(ref, { ...body(p, amount), transactionId: id, userId, status: 'active', history: [], createdAt: serverTimestamp(), updatedAt: serverTimestamp() })
  })
  return id
}

export async function updatePersonalTransaction(userId, id, p) {
  ensureOnline()
  const amount = validAmount(p.amount)
  const ref = doc(db, COL, id)
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref)
    if (!snap.exists() || snap.data().userId !== userId) throw new AppError('Permission Denied')
    const o = snap.data()
    const prev = { amount: o.amount, category: o.category, categoryName: o.categoryName, description: o.description, date: o.date, time: o.time, paymentMethod: o.paymentMethod, note: o.note, receiptUrl: o.receiptUrl, editedAt: Date.now() }
    const next = body({ ...p, type: o.type }, amount)
    tx.update(ref, { ...next, history: [...(o.history || []), prev], updatedAt: serverTimestamp() })
  })
}

const snapshotOf = (t) => ({ type: t.type, amount: t.amount, category: t.category, categoryName: t.categoryName, description: t.description, date: t.date, time: t.time, paymentMethod: t.paymentMethod, note: t.note, receiptUrl: t.receiptUrl })

// Delete = move to Trash (status flag) + permanent archive record. Balance is derived, so it is always correct.
export async function trashPersonalTransaction(userId, t) {
  ensureOnline()
  const b = writeBatch(db)
  b.update(doc(db, COL, t.id), { status: 'deleted', deletedAt: serverTimestamp(), deletedBy: userId, updatedAt: serverTimestamp() })
  b.set(doc(db, 'personalTransactionArchives', `${t.id}_${Date.now()}`), { transactionId: t.id, userId, action: 'deleted', original: snapshotOf(t), originalAmount: t.amount, deletedBy: userId, deletedAt: serverTimestamp() })
  await b.commit()
}
export async function restorePersonalTransaction(userId, t) {
  ensureOnline()
  const b = writeBatch(db)
  b.update(doc(db, COL, t.id), { status: 'active', deletedAt: null, deletedBy: null, restoredAt: serverTimestamp(), updatedAt: serverTimestamp() })
  b.set(doc(db, 'personalTransactionArchives', `${t.id}_${Date.now()}`), { transactionId: t.id, userId, action: 'restored', original: snapshotOf(t), originalAmount: t.amount, deletedBy: userId, deletedAt: serverTimestamp() })
  await b.commit()
}
