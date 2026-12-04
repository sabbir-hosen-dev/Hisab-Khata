import { useEffect, useMemo, useState } from 'react'
import { collection, doc, onSnapshot, query, where } from 'firebase/firestore'
import { db } from '../config/firebase'
import { useSnapshot } from './useSnapshot'
import { replayLedger } from '../utils/ledger'

// Groups the user actively belongs to (live), each with the user's role.
export function useMyGroups(uid) {
  const m = useSnapshot(() => (uid ? query(collection(db, 'groupMembers'), where('userId', '==', uid), where('status', '==', 'active')) : null), [uid])
  const ids = useMemo(() => (m.data || []).map((x) => x.groupId).sort().join(','), [m.data])
  const [docs, setDocs] = useState({})
  useEffect(() => {
    if (!ids) { setDocs({}); return undefined }
    const unsubs = ids.split(',').map((id) => onSnapshot(doc(db, 'groups', id), (s) => setDocs((d) => ({ ...d, [id]: s.exists() ? { id: s.id, ...s.data() } : null })), () => setDocs((d) => ({ ...d, [id]: null }))))
    return () => unsubs.forEach((u) => u())
  }, [ids])
  const list = useMemo(() => (m.data || []).map((mm) => (docs[mm.groupId] ? { ...docs[mm.groupId], myRole: mm.role } : null)).filter(Boolean), [m.data, docs])
  const loading = m.loading || (!!ids && ids.split(',').some((id) => !(id in docs)))
  return { groups: list, loading, error: m.error, retry: m.retry }
}

// Ledgers (derived balances) for several groups at once - dashboard & reports.
export function useGroupLedgers(ids) {
  const key = ids.join(',')
  const [entries, setEntries] = useState({})
  const [loaded, setLoaded] = useState({})
  useEffect(() => {
    if (!key) { setEntries({}); setLoaded({}); return undefined }
    const unsubs = key.split(',').map((id) => onSnapshot(query(collection(db, 'groupTransactions'), where('groupId', '==', id)),
      (s) => { setEntries((e) => ({ ...e, [id]: s.docs.map((d) => ({ id: d.id, ...d.data() })) })); setLoaded((l) => ({ ...l, [id]: true })) },
      () => setLoaded((l) => ({ ...l, [id]: true }))))
    return () => unsubs.forEach((u) => u())
  }, [key])
  const ledgers = useMemo(() => { const o = {}; Object.entries(entries).forEach(([id, e]) => { o[id] = { entries: e, ledger: replayLedger(e) } }); return o }, [entries])
  return { ledgers, loading: !!key && key.split(',').some((id) => !loaded[id]) }
}

// Everything for one group page.
export function useGroupData(gid, uid) {
  const group = useSnapshot(() => (gid ? doc(db, 'groups', gid) : null), [gid])
  const members = useSnapshot(() => (gid ? query(collection(db, 'groupMembers'), where('groupId', '==', gid)) : null), [gid])
  const txs = useSnapshot(() => (gid ? query(collection(db, 'groupTransactions'), where('groupId', '==', gid)) : null), [gid])
  const edits = useSnapshot(() => (gid ? query(collection(db, 'groupEditRequests'), where('groupId', '==', gid)) : null), [gid])
  const me = (members.data || []).find((m) => m.userId === uid && m.status === 'active') || null
  const isAdmin = !!me && ['owner', 'admin'].includes(me.role)
  const joins = useSnapshot(() => (gid && isAdmin ? query(collection(db, 'groupJoinRequests'), where('groupId', '==', gid)) : null), [gid, isAdmin])
  const ledger = useMemo(() => replayLedger(txs.data || []), [txs.data])
  const entries = useMemo(() => [...(txs.data || [])].sort((a, b) => (b.createdMs || 0) - (a.createdMs || 0)), [txs.data])
  const loading = group.loading || members.loading || txs.loading
  const error = group.error || members.error || txs.error
  const retry = () => { group.retry(); members.retry(); txs.retry(); edits.retry() }
  return { group: group.data, members: members.data || [], me, isAdmin, isOwner: me?.role === 'owner', ledger, entries, edits: edits.data || [], joins: (joins.data || []), loading, error, retry }
}

export function useMyInvitations(uid) {
  return useSnapshot(() => (uid ? query(collection(db, 'groupInvitations'), where('inviteeId', '==', uid), where('status', '==', 'pending')) : null), [uid])
}
