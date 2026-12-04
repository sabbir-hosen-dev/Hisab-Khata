export class AppError extends Error {}
export class DuplicateError extends AppError {
  constructor(msg = 'Duplicate Transaction: এই লেনদেন আগেই সংরক্ষিত হয়েছে।') { super(msg) }
}
// Financial writes must never appear "saved" while offline.
export function ensureOnline() {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) throw new AppError('Network Error: ইন্টারনেট নেই। অনলাইন হয়ে আবার চেষ্টা করুন।')
}
export function errMsg(e) {
  if (!e) return 'অজানা সমস্যা হয়েছে।'
  if (e instanceof AppError) return e.message
  const code = e.code || ''
  if (code.includes('permission-denied')) return 'Permission Denied: এই কাজের অনুমতি নেই।'
  if (code.includes('unavailable') || code.includes('network')) return 'Network Error: সংযোগে সমস্যা হয়েছে।'
  if (code.includes('failed-precondition') && /index/i.test(e.message || '')) return 'Firestore Index প্রয়োজন। Console-এর লিংক থেকে তৈরি করুন।'
  if (code.includes('not-found')) return 'তথ্য পাওয়া যায়নি।'
  return e.message || 'অজানা সমস্যা হয়েছে।'
}
