import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { collection, query, where } from 'firebase/firestore'
import { Plus, UserPlus } from 'lucide-react'
import { db } from '../../config/firebase'
import { useAuth } from '../../contexts/AuthContext'
import { useSnapshot } from '../../hooks/useSnapshot'
import { useGroupLedgers, useMyGroups, useMyInvitations } from '../../hooks/useGroups'
import { useMoney } from '../../hooks/useMoney'
import Modal from '../../components/ui/Modal'
import Avatar from '../../components/ui/Avatar'
import ImagePicker from '../../components/ui/ImagePicker'
import { ErrorBox, Field } from '../../components/ui/Form'
import { Badge, Empty, ErrorState, Section, Skeleton } from '../../components/ui/Feedback'
import { useToast } from '../../components/ui/Toast'
import { createGroup, requestJoin, respondInvitation } from '../../services/groups/groupService'
import { errMsg } from '../../services/firebase/guard'
import { check, groupSchema } from '../../utils/validators'

export default function GroupsPage() {
  const { user, profile } = useAuth()
  const uid = user.uid
  const nav = useNavigate()
  const toast = useToast()
  const money = useMoney()
  const my = useMyGroups(uid)
  const inv = useMyInvitations(uid)
  const reqs = useSnapshot(() => query(collection(db, 'groupJoinRequests'), where('userId', '==', uid), where('status', '==', 'pending')), [uid])
  const ids = my.groups.map((g) => g.id)
  const gl = useGroupLedgers(ids)
  const [modal, setModal] = useState(null)
  const [f, setF] = useState({ name: '', description: '', photoURL: '' })
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const close = () => { setModal(null); setError('') }

  const create = async (e) => {
    e.preventDefault()
    const v = check(groupSchema, f)
    if (!v.ok) return setError(v.error)
    setError(''); setBusy(true)
    try { const gid = await createGroup(profile, f); toast.success('গ্রুপ তৈরি হয়েছে'); nav(`/groups/${gid}`) } catch (err) { setError(errMsg(err)); setBusy(false) }
  }
  const join = async (e) => {
    e.preventDefault()
    if (code.trim().length < 4) return setError('সঠিক Invite Code দিন।')
    setError(''); setBusy(true)
    try { const g = await requestJoin(profile, code); toast.success(`"${g.groupName}" গ্রুপে অনুরোধ পাঠানো হয়েছে`); setCode(''); close() } catch (err) { setError(errMsg(err)) } finally { setBusy(false) }
  }
  const respond = async (i, accept) => { try { await respondInvitation(profile, i, accept); toast.success(accept ? 'গ্রুপে যুক্ত হয়েছেন' : 'আমন্ত্রণ প্রত্যাখ্যাত') } catch (err) { toast.error(errMsg(err)) } }

  if (my.error) return <ErrorState error={my.error} onRetry={my.retry} />
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div><h2 className="text-lg font-bold">যৌথ গ্রুপ হিসাব</h2><p className="text-xs text-gray-500">বন্ধু, পরিবার বা রুমমেটদের সাথে হিসাব</p></div>
        <div className="flex gap-2">
          <button type="button" className="btn btn-ghost" onClick={() => setModal('join')}><UserPlus className="h-4 w-4" />যোগ দিন</button>
          <button type="button" className="btn btn-primary" onClick={() => setModal('create')}><Plus className="h-4 w-4" />নতুন গ্রুপ</button>
        </div>
      </div>
      {(inv.data || []).length > 0 && (
        <Section title="গ্রুপ আমন্ত্রণ">
          <div className="card divide-y divide-gray-100 dark:divide-gray-800">{inv.data.map((i) => (
            <div key={i.id} className="flex items-center justify-between gap-2 p-3 text-sm"><span className="min-w-0 truncate font-semibold">{i.groupName}</span>
              <span className="flex gap-2"><button type="button" className="btn btn-primary !px-3 !py-1.5 text-xs" onClick={() => respond(i, true)}>গ্রহণ</button><button type="button" className="btn btn-ghost !px-3 !py-1.5 text-xs" onClick={() => respond(i, false)}>বাদ</button></span></div>))}</div>
        </Section>
      )}
      {(reqs.data || []).length > 0 && <div className="card p-3 text-xs text-gray-600">অপেক্ষমাণ Join Request: {reqs.data.map((r) => r.groupName).join(', ')}</div>}
      {my.loading ? <Skeleton rows={3} h="h-20" /> : my.groups.length === 0 ? <Empty text="আপনি এখনো কোনো গ্রুপে যুক্ত নন। নতুন গ্রুপ তৈরি করুন অথবা Invite Code দিয়ে যোগ দিন।" /> : (
        <div className="space-y-2.5">
          {my.groups.map((g) => {
            const l = gl.ledgers[g.id]?.ledger
            return (
              <Link key={g.id} to={`/groups/${g.id}`} className="card flex items-center justify-between gap-3 p-4 transition hover:shadow-md">
                <div className="flex min-w-0 items-center gap-3"><Avatar src={g.photoURL} name={g.name} size="lg" />
                  <div className="min-w-0"><h3 className="truncate text-sm font-bold">{g.name}</h3><p className="truncate text-xs text-gray-500">{g.description || 'যৌথ হিসাব'}</p><div className="mt-1 flex gap-1.5"><Badge tone="blue">{g.myRole}</Badge>{g.status === 'archived' && <Badge>আর্কাইভ</Badge>}</div></div></div>
                <div className="text-right"><p className="text-[11px] text-gray-500">ফান্ড</p><p className="text-sm font-bold text-brand-600">{money(l?.pool || 0)}</p></div>
              </Link>
            )
          })}
        </div>
      )}
      {modal === 'create' && (
        <Modal title="নতুন গ্রুপ তৈরি করুন" onClose={close}>
          <form onSubmit={create} noValidate><ErrorBox>{error}</ErrorBox>
            <ImagePicker round value={f.photoURL} onChange={(u) => setF({ ...f, photoURL: u })} label="গ্রুপের ছবি (ঐচ্ছিক)" />
            <Field label="গ্রুপের নাম *"><input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="যেমন: মেস বাজার হিসাব" /></Field>
            <Field label="বিবরণ"><input className="input" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
            <button type="submit" disabled={busy} className="btn btn-primary w-full">{busy ? 'তৈরি হচ্ছে…' : 'গ্রুপ তৈরি করুন'}</button></form>
        </Modal>
      )}
      {modal === 'join' && (
        <Modal title="Invite Code দিয়ে যোগ দিন" onClose={close}>
          <form onSubmit={join} noValidate><ErrorBox>{error}</ErrorBox>
            <Field label="Invite Code" hint="Owner/Admin গ্রহণ করলে আপনি সদস্য হবেন।"><input className="input text-center font-mono uppercase tracking-widest" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} maxLength={12} autoCapitalize="characters" /></Field>
            <button type="submit" disabled={busy} className="btn btn-primary w-full">{busy ? 'পাঠানো হচ্ছে…' : 'যোগ দেওয়ার অনুরোধ পাঠান'}</button></form>
        </Modal>
      )}
    </div>
  )
}
