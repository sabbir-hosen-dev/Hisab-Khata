import { doc, setDoc, updateDoc, deleteDoc, runTransaction, serverTimestamp } from 'firebase/firestore'
import { db } from '../../config/firebase'
import { AppError, DuplicateError, ensureOnline } from '../firebase/guard'
import { addPersonalTransaction } from '../transactions/personalService'
import { newId } from '../../utils/id'
import { round2, toNum } from '../../utils/format'
import { nextDue, parseDate } from '../../utils/dates'
import { goalSaved } from '../../utils/finance'

// ---- Categories ----
export async function addCategory(userId, { type, name, icon }) {
  ensureOnline()
  const n = name.trim()
  if (!n) throw new AppError('ক্যাটাগরির নাম দিন।')
  const id = newId('CAT')
  await setDoc(doc(db, 'categories', id), { categoryId: id, userId, type, name: n, icon: icon || 'Tag', createdAt: serverTimestamp() })
}
export const removeCategory = (id) => { ensureOnline(); return deleteDoc(doc(db, 'categories', id)) }

// ---- Budgets (category 'all' = overall monthly budget) ----
export async function saveBudget(userId, { month, category, categoryName, limitAmount }) {
  ensureOnline()
  const limit = round2(toNum(limitAmount))
  if (!(limit > 0)) throw new AppError('Invalid Amount')
  const id = `${userId}_${month}_${category}`
  await setDoc(doc(db, 'budgets', id), { budgetId: id, userId, month, category, categoryName, limitAmount: limit, updatedAt: serverTimestamp() }, { merge: true })
}
export const removeBudget = (id) => { ensureOnline(); return deleteDoc(doc(db, 'budgets', id)) }

// Budget warning notifications are created once per month/category/level (deterministic id).
export async function checkBudgetAlerts(userId, prefs, budgets, expenses, month) {
  if (prefs?.budget === false) return
  for (const b of budgets.filter((x) => x.month === month)) {
    const spent = expenses.filter((t) => t.date?.startsWith(month) && (b.category === 'all' || t.category === b.category)).reduce((a, t) => a + toNum(t.amount), 0)
    const level = spent > b.limitAmount ? 'exceeded' : spent >= b.limitAmount * 0.8 ? 'warning' : null
    if (!level) continue
    const id = `BW_${userId}_${month}_${b.category}_${level}`
    try {
      await runTransaction(db, async (tx) => {
        const ref = doc(db, 'notifications', id)
        if ((await tx.get(ref)).exists()) return
        tx.set(ref, { recipientId: userId, senderId: userId, type: 'budget_warning', groupId: '', link: '/personal?tab=plan', read: false, createdAt: serverTimestamp(),
          title: level === 'exceeded' ? 'বাজেট সীমা অতিক্রম!' : 'বাজেট সতর্কতা (৮০%)', message: `${b.categoryName}: ${level === 'exceeded' ? 'বাজেট সীমা ছাড়িয়ে গেছে।' : '৮০% বাজেট ব্যবহার হয়েছে।'}` })
      })
    } catch { /* best effort */ }
  }
}

// ---- Savings goals (never counted as income) ----
export async function createGoal(userId, { goalName, targetAmount, targetDate }) {
  ensureOnline()
  const target = round2(toNum(targetAmount))
  if (!goalName.trim() || !(target > 0)) throw new AppError('লক্ষ্যের নাম ও সঠিক পরিমাণ দিন।')
  const id = newId('SAV')
  await setDoc(doc(db, 'savingsGoals', id), { goalId: id, userId, goalName: goalName.trim(), targetAmount: target, targetDate: targetDate || '', status: 'active', entries: [], createdAt: serverTimestamp() })
}
// amount > 0 deposit, amount < 0 withdrawal
export async function goalEntry(userId, goal, amount, date) {
  ensureOnline()
  const amt = round2(toNum(amount))
  if (!amt) throw new AppError('Invalid Amount')
  let completedNow = false
  await runTransaction(db, async (tx) => {
    const ref = doc(db, 'savingsGoals', goal.id)
    const snap = await tx.get(ref)
    if (!snap.exists() || snap.data().userId !== userId) throw new AppError('Permission Denied')
    const g = { id: snap.id, ...snap.data() }
    const saved = goalSaved(g)
    if (saved + amt < 0) throw new AppError('সঞ্চয়ের চেয়ে বেশি তোলা যাবে না।')
    const total = round2(saved + amt)
    const wasDone = saved >= g.targetAmount
    const done = total >= g.targetAmount
    completedNow = done && !wasDone
    tx.update(ref, { entries: [...(g.entries || []), { id: newId('SE'), amount: amt, date }], status: done ? 'completed' : 'active', updatedAt: serverTimestamp() })
  })
  if (completedNow) await selfNotify(userId, goal)
}
async function selfNotify(userId, goal) {
  try {
    await setDoc(doc(db, 'notifications', `SG_${goal.id}`), { recipientId: userId, senderId: userId, type: 'savings_completed', title: 'সঞ্চয় লক্ষ্য পূরণ!', message: `"${goal.goalName}" লক্ষ্য সম্পূর্ণ হয়েছে।`, link: '/personal?tab=plan', groupId: '', read: false, createdAt: serverTimestamp() })
  } catch { /* best effort */ }
}
export const archiveGoal = (id) => { ensureOnline(); return updateDoc(doc(db, 'savingsGoals', id), { status: 'archived' }) }

// ---- Recurring (client-side due detection; user confirms, no background jobs on Spark) ----
export async function createRecurring(userId, p) {
  ensureOnline()
  const amount = round2(toNum(p.amount))
  if (!(amount > 0) || !p.description.trim()) throw new AppError('বিবরণ ও সঠিক পরিমাণ দিন।')
  const id = newId('REC')
  await setDoc(doc(db, 'recurringTransactions', id), { recurringId: id, userId, type: p.type, amount, category: p.category, categoryName: p.categoryName, description: p.description.trim(), frequency: p.frequency, nextDueDate: p.nextDueDate, anchorDay: parseDate(p.nextDueDate).getDate(), active: true, createdAt: serverTimestamp() })
}
export const toggleRecurring = (r) => { ensureOnline(); return updateDoc(doc(db, 'recurringTransactions', r.id), { active: !r.active }) }
export const removeRecurring = (id) => { ensureOnline(); return deleteDoc(doc(db, 'recurringTransactions', id)) }
export const skipRecurring = (r) => { ensureOnline(); return updateDoc(doc(db, 'recurringTransactions', r.id), { nextDueDate: nextDue(r.nextDueDate, r.frequency, r.anchorDay) }) }
export async function confirmRecurring(userId, r) {
  const key = `REC_${r.id}_${r.nextDueDate}` // same due date can only be posted once
  try {
    await addPersonalTransaction(userId, { type: r.type, amount: r.amount, category: r.category, categoryName: r.categoryName, description: `${r.description} (নিয়মিত)`, date: r.nextDueDate, paymentMethod: 'Cash' }, key)
  } catch (e) { if (!(e instanceof DuplicateError)) throw e }
  await updateDoc(doc(db, 'recurringTransactions', r.id), { nextDueDate: nextDue(r.nextDueDate, r.frequency, r.anchorDay), lastPostedDate: r.nextDueDate })
}
