import { useState } from 'react'
import { ConfirmModal } from '../ui/Modal'
import { ErrorBox, Field } from '../ui/Form'
import ImagePicker from '../ui/ImagePicker'
import { useToast } from '../ui/Toast'
import { errMsg } from '../../services/firebase/guard'
import { updateGroup } from '../../services/groups/groupService'
import { check, groupSchema } from '../../utils/validators'

export default function GroupSettings({ group, isOwner }) {
  const toast = useToast()
  const [f, setF] = useState({ name: group.name, description: group.description || '', photoURL: group.photoURL || '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const archived = group.status === 'archived'
  const save = async (e) => {
    e.preventDefault()
    const v = check(groupSchema, f)
    if (!v.ok) return setError(v.error)
    setError(''); setBusy(true)
    try { await updateGroup(group.id, { name: f.name.trim(), description: f.description, photoURL: f.photoURL }); toast.success('গ্রুপ আপডেট হয়েছে') } catch (err) { setError(errMsg(err)) } finally { setBusy(false) }
  }
  const toggleArchive = async () => {
    setBusy(true)
    try { await updateGroup(group.id, { status: archived ? 'active' : 'archived' }); toast.success(archived ? 'গ্রুপ সক্রিয় হয়েছে' : 'গ্রুপ আর্কাইভ হয়েছে'); setConfirm(false) } catch (err) { toast.error(errMsg(err)) } finally { setBusy(false) }
  }
  return (
    <div className="space-y-4">
      <form onSubmit={save} className="card p-4" noValidate>
        <ErrorBox>{error}</ErrorBox>
        <ImagePicker round value={f.photoURL} onChange={(u) => setF({ ...f, photoURL: u })} label="গ্রুপের ছবি" />
        <Field label="গ্রুপের নাম"><input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
        <Field label="বিবরণ"><input className="input" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
        <button type="submit" disabled={busy} className="btn btn-primary w-full">সংরক্ষণ করুন</button>
      </form>
      {isOwner && (
        <div className="card space-y-2 p-4 text-xs">
          <p className="text-sm font-bold">{archived ? 'গ্রুপ সক্রিয় করুন' : 'গ্রুপ আর্কাইভ করুন'}</p>
          <p className="text-gray-500">গ্রুপ কখনো হার্ড ডিলিট হয় না। আর্কাইভ করলে নতুন এন্ট্রি বন্ধ থাকে, ইতিহাস দেখা যায়।</p>
          <button type="button" className={`btn w-full ${archived ? 'btn-primary' : 'btn-danger'}`} onClick={() => setConfirm(true)}>{archived ? 'সক্রিয় করুন' : 'আর্কাইভ করুন'}</button>
        </div>
      )}
      {confirm && <ConfirmModal title={archived ? 'গ্রুপ সক্রিয় করবেন?' : 'গ্রুপ আর্কাইভ করবেন?'} message={archived ? 'আবার নতুন লেনদেন যুক্ত করা যাবে।' : 'আর নতুন লেনদেন যুক্ত করা যাবে না।'} danger={!archived} busy={busy} onClose={() => setConfirm(false)} onConfirm={toggleArchive} />}
    </div>
  )
}
