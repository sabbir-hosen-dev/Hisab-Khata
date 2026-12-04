import { addDoc, collection, doc, updateDoc, writeBatch, serverTimestamp } from 'firebase/firestore'
import { db } from '../../config/firebase'

// type: group_invite | join_request | request_accepted | request_rejected | member_joined | deposit | expense |
//       settlement | edit_request | edit_approved | edit_rejected | budget_warning | savings_completed
export async function notify(senderId, recipientId, { type, title, message, link = '', groupId = '' }) {
  if (!recipientId || recipientId === senderId) return
  try {
    await addDoc(collection(db, 'notifications'), { recipientId, senderId, type, title, message, link, groupId, read: false, createdAt: serverTimestamp() })
  } catch { /* notifications are best-effort and must never block a financial action */ }
}
export async function notifyMany(senderId, recipientIds, payload) {
  const ids = [...new Set(recipientIds)].filter((id) => id && id !== senderId)
  if (!ids.length) return
  try {
    const b = writeBatch(db)
    ids.forEach((rid) => b.set(doc(collection(db, 'notifications')), { recipientId: rid, senderId, ...payload, link: payload.link || '', groupId: payload.groupId || '', read: false, createdAt: serverTimestamp() }))
    await b.commit()
  } catch { /* best effort */ }
}
export const markRead = (id) => updateDoc(doc(db, 'notifications', id), { read: true })
export async function markAllRead(items) {
  const unread = items.filter((n) => !n.read).slice(0, 400)
  if (!unread.length) return
  const b = writeBatch(db)
  unread.forEach((n) => b.update(doc(db, 'notifications', n.id), { read: true }))
  await b.commit()
}
