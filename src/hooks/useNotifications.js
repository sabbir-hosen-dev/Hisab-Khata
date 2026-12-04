import { useMemo } from 'react'
import { collection, query, where } from 'firebase/firestore'
import { db } from '../config/firebase'
import { useSnapshot } from './useSnapshot'
import { tsMs } from '../utils/dates'

const GROUP_TYPES = ['group_invite', 'join_request', 'request_accepted', 'request_rejected', 'member_joined', 'deposit', 'expense', 'settlement', 'edit_request', 'edit_approved', 'edit_rejected']
export function useNotifications(uid, prefs = {}) {
  const r = useSnapshot(() => (uid ? query(collection(db, 'notifications'), where('recipientId', '==', uid)) : null), [uid])
  const items = useMemo(() => (r.data || [])
    .filter((n) => !(prefs.group === false && GROUP_TYPES.includes(n.type)))
    .sort((a, b) => tsMs(b.createdAt) - tsMs(a.createdAt)), [r.data, prefs.group])
  return { ...r, items, unread: items.filter((n) => !n.read).length }
}
