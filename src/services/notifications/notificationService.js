import { collection, doc, getDoc, getDocs, query, setDoc, updateDoc, where, serverTimestamp } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { tsMillis } from '../../utils/formatters';

/** id দিলে একই id-তে একবারের বেশি নোটিফিকেশন তৈরি হয় না */
export const createNotification = async ({ recipientId, title, message, type = 'info', link = '', id }) => {
  if (!recipientId) return false;
  const ref = id ? doc(db, 'notifications', id) : doc(collection(db, 'notifications'));
  if (id) {
    const existing = await getDoc(ref);
    if (existing.exists()) return false;
  }
  await setDoc(ref, { recipientId, title, message, type, link, read: false, createdAt: serverTimestamp() });
  return true;
};

/** একাধিক জনকে নোটিফিকেশন (ব্যর্থ হলে মূল কাজে প্রভাব ফেলে না) */
export const notifyMany = async (recipientIds = [], payload = {}) => {
  const unique = [...new Set(recipientIds.filter(Boolean))];
  await Promise.allSettled(unique.map((recipientId) => createNotification({ ...payload, recipientId })));
};

export const fetchNotifications = async (userId) => {
  const snap = await getDocs(query(collection(db, 'notifications'), where('recipientId', '==', userId)));
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => tsMillis(b.createdAt) - tsMillis(a.createdAt))
    .slice(0, 100);
};

export const markNotificationRead = (id) => updateDoc(doc(db, 'notifications', id), { read: true });

export const markAllNotificationsRead = async (items = []) => {
  await Promise.all(items.filter((n) => !n.read).map((n) => markNotificationRead(n.id)));
};

export const countUnreadNotifications = async (userId) => {
  const snap = await getDocs(
    query(collection(db, 'notifications'), where('recipientId', '==', userId), where('read', '==', false))
  );
  return snap.size;
};
