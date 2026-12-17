import { useState } from 'react'
import { Check, UserPlus, Users, X } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import Avatar from '../ui/Avatar'
import Modal, { ConfirmModal } from '../ui/Modal'
import { ErrorBox, Field } from '../ui/Form'
import { Empty, ErrorState, Section, Skeleton } from '../ui/Feedback'
import { notify } from '../ui/toastApi'
import { api, errMsg } from '../../services/api'
import { invalidate, useQuery } from '../../lib/query'

export default function FriendsPanel() {
  const nav = useNavigate()
  const q = useQuery(['friends'], () => api.get('/friends'))
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [pair, setPair] = useState(null)
  const [pairName, setPairName] = useState('')
  const [remove, setRemove] = useState(null)
  const done = () => invalidate('friends', 'notif')
  const send = async (e) => {
    e.preventDefault()
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError('সঠিক ইমেইল দিন।')
    setBusy(true); setError('')
    try { await api.post('/friends/requests', { email: email.trim() }); notify.success('বন্ধুত্বের অনুরোধ পাঠানো হয়েছে'); setEmail(''); done() } catch (err) { setError(errMsg(err)) } finally { setBusy(false) }
  }
  const act = async (fn, ok) => { setBusy(true); try { await fn(); done(); if (ok) notify.success(ok) } catch (e) { notify.error(errMsg(e)) } finally { setBusy(false) } }
  const createPair = async () => {
    setBusy(true)
    try { const r = await api.post('/groups/pair', { friendId: pair.userId, name: pairName.trim() || undefined }); invalidate('group', 'dash'); notify.success('দুই-সদস্যের গ্রুপ তৈরি হয়েছে'); nav(`/groups/${r.item._id}`) } catch (e) { notify.error(errMsg(e)); setBusy(false) }
  }
  if (q.error && !q.data) return <ErrorState error={q.error} onRetry={q.refetch} />
  if (q.loading) return <Skeleton rows={3} />
  const d = q.data || {}
  return (
    <div className="space-y-4">
      <form onSubmit={send} className="card space-y-2 p-4" noValidate>
        <p className="text-sm font-bold">বন্ধু যোগ করুন</p>
        <ErrorBox>{error}</ErrorBox>
        <div className="flex gap-2"><input type="email" className="input" placeholder="বন্ধুর ইমেইল" value={email} onChange={(e) => setEmail(e.target.value)} /><button type="submit" disabled={busy} className="btn btn-primary"><UserPlus className="h-4 w-4" /></button></div>
        <p className="text-[11px] text-gray-500">বন্ধুকে আগে অ্যাপে রেজিস্টার করতে হবে। সে অনুরোধ গ্রহণ করলে দুজনে মিলে দুই-সদস্যের গ্রুপ তৈরি করতে পারবেন।</p>
      </form>
      {(d.incoming || []).length > 0 && (
        <Section title={`আসা অনুরোধ (${(d.incoming || []).length})`}>
          <div className="card divide-y divide-gray-100 dark:divide-gray-800">{(d.incoming || []).map((r) => (
            <div key={r._id} className="flex items-center gap-3 p-3"><Avatar src={r.photoURL} name={r.name} size="sm" /><p className="min-w-0 flex-1 truncate text-sm font-semibold">{r.name}</p>
              <button type="button" disabled={busy} aria-label="গ্রহণ" className="btn btn-primary !p-2" onClick={() => act(() => api.post(`/friends/requests/${r._id}/accept`), 'বন্ধু যুক্ত হয়েছে')}><Check className="h-4 w-4" /></button>
              <button type="button" disabled={busy} aria-label="প্রত্যাখ্যান" className="btn btn-ghost !p-2" onClick={() => act(() => api.post(`/friends/requests/${r._id}/reject`), 'প্রত্যাখ্যাত')}><X className="h-4 w-4" /></button></div>))}</div>
        </Section>
      )}
      {(d.outgoing || []).length > 0 && (
        <Section title="পাঠানো অনুরোধ">
          <div className="card divide-y divide-gray-100 dark:divide-gray-800">{(d.outgoing || []).map((r) => <div key={r._id} className="flex items-center gap-3 p-3"><Avatar src={r.photoURL} name={r.name} size="sm" /><p className="min-w-0 flex-1 truncate text-sm">{r.name} <span className="text-[11px] text-gray-400">• অপেক্ষমাণ</span></p><button type="button" className="btn btn-ghost !px-3 !py-1.5 text-xs" disabled={busy} onClick={() => act(() => api.del(`/friends/requests/${r._id}`), 'অনুরোধ বাতিল হয়েছে')}>বাতিল</button></div>)}</div>
        </Section>
      )}
      <Section title={`বন্ধু (${(d.friends || []).length})`}>
        {(d.friends || []).length === 0 ? <Empty icon={Users} text="এখনো কোনো বন্ধু নেই।" /> : (
          <div className="card divide-y divide-gray-100 dark:divide-gray-800">{(d.friends || []).map((fr) => (
            <div key={fr.userId} className="flex items-center gap-3 p-3"><Avatar src={fr.photoURL} name={fr.name} size="md" /><p className="min-w-0 flex-1 truncate text-sm font-semibold">{fr.name}</p>
              <button type="button" className="btn btn-primary !px-3 !py-1.5 text-xs" onClick={() => { setPair(fr); setPairName('') }}>দুজনের গ্রুপ</button>
              <button type="button" className="btn btn-ghost !px-3 !py-1.5 text-xs" onClick={() => setRemove(fr)}>সরান</button></div>))}</div>
        )}
      </Section>
      {pair && (
        <Modal title={`${pair.name}-এর সাথে গ্রুপ`} onClose={busy ? undefined : () => setPair(null)}>
          <Field label="গ্রুপের নাম (ঐচ্ছিক)"><input className="input" value={pairName} onChange={(e) => setPairName(e.target.value)} placeholder="খালি রাখলে দুজনের নাম হবে" /></Field>
          <p className="mb-3 text-[11px] text-gray-500">এই গ্রুপে ঠিক দুজন সদস্য থাকবেন; আর কাউকে যোগ করা যাবে না।</p>
          <button type="button" className="btn btn-primary w-full" disabled={busy} onClick={createPair}>{busy ? 'তৈরি হচ্ছে…' : 'গ্রুপ তৈরি করুন'}</button>
        </Modal>
      )}
      {remove && <ConfirmModal title={`${remove.name}-কে বন্ধুতালিকা থেকে সরাবেন?`} message="আপনাদের যৌথ গ্রুপ, লেনদেন ও Settlement-এর ইতিহাস অক্ষত থাকবে; শুধু বন্ধুত্ব শেষ হবে।" danger confirmText="সরান" busy={busy} onClose={() => setRemove(null)} onConfirm={async () => { await act(() => api.del(`/friends/${remove.userId}`), 'বন্ধুত্ব শেষ হয়েছে'); setRemove(null) }} />}
    </div>
  )
}
