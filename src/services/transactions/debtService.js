import { doc, setDoc, updateDoc, serverTimestamp } from 'firebase/firestore'
import { db } from '../../config/firebase'
import { AppError, ensureOnline } from '../firebase/guard'
import { newId } from '../../utils/id'
import { round2, toNum } from '../../utils/format'

export async function createDebt(userId, p) {
  ensureOnline()
  const totalAmount = round2(toNum(p.totalAmount))
  if (!(totalAmount > 0)) throw new AppError('Invalid Amount')
  const id = newId('DBT')
  await setDoc(doc(db, 'debts', id), { debtId: id, userId, type: p.type, personName: p.personName.trim(), phone: p.phone || '', totalAmount, issueDate: p.issueDate, dueDate: p.dueDate || '', note: p.note || '', createdAt: serverTimestamp(), updatedAt: serverTimestamp() })
  return id
}
export async function updateDebt(id, p) {
  ensureOnline()
  await updateDoc(doc(db, 'debts', id), { personName: p.personName.trim(), phone: p.phone || '', dueDate: p.dueDate || '', note: p.note || '', updatedAt: serverTimestamp() })
}
// Payments are immutable history. Remaining amount is always derived from them.
export async function addDebtPayment(userId, debtView, p) {
  ensureOnline()
  const amount = round2(toNum(p.amount))
  if (!(amount > 0)) throw new AppError('Invalid Amount')
  if (amount > debtView.remaining + 0.001) throw new AppError(`বাকি টাকার (${debtView.remaining}) বেশি পরিশোধ করা যাবে না।`)
  const id = newId('DPM')
  await setDoc(doc(db, 'debtPayments', id), { paymentId: id, debtId: debtView.id, userId, amount, date: p.date, method: p.method || 'Cash', note: p.note || '', createdAt: serverTimestamp() })
}
