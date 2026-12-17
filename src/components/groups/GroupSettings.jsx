import { useState } from 'react'
import { Copy, RefreshCw } from 'lucide-react'
import { ConfirmModal } from '../ui/Modal'
import { ErrorBox, Field, Row, RowGroup, Toggle } from '../ui/Form'
import CustomSelect from '../ui/CustomSelect'
import SelectWithOther from '../ui/SelectWithOther'
import ImagePicker from '../ui/ImagePicker'
import { notify } from '../ui/toastApi'
import { api, errMsg } from '../../services/api'
import { invalidate } from '../../lib/query'

const CATS = [['friends', 'বন্ধু'], ['family', 'পরিবার'], ['mess', 'মেস / বাসা'], ['travel', 'ভ্রমণ'], ['business', 'ব্যবসা']].map(([value, label]) => ({ value, label }))
export default function GroupSettings({ group, isOwner, onDeleted }) {
  const [f, setF] = useState({ name: group.name, description: group.description || '', image: group.image || '', category: group.category || 'friends' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [confirm, setConfirm] = useState(null)
  const [typed, setTyped] = useState('')
  const patch = async (body, ok = 'আপডেট হয়েছে') => { setBusy(true); try { await api.patch(`/groups/${group._id}`, body); invalidate('group'); notify.success(ok); return true } catch (e) { notify.error(errMsg(e)); return false } finally { setBusy(false) } }
  const save = async (e) => { e.preventDefault(); if (f.name.trim().length < 2) return setError('গ্রুপের নাম কমপক্ষে ২ অক্ষর।'); setError(''); await patch({ name: f.name.trim(), description: f.description, image: f.image, category: f.category }, 'গ্রুপ আপডেট হয়েছে') }
  const copy = async (t) => { try { await navigator.clipboard.writeText(t); notify.success('কপি হয়েছে') } catch { notify.error('কপি করা যায়নি') } }
  const archived = group.status !== 'active'
  const run = async (fn, ok, after) => { setBusy(true); try { await fn(); invalidate('group', 'dash'); notify.success(ok); setConfirm(null); setTyped(''); after?.() } catch (e) { notify.error(errMsg(e)) } finally { setBusy(false) } }
  return (
    <div className="space-y-4">
      <form onSubmit={save} className="card p-4" noValidate>
        <ErrorBox>{error}</ErrorBox>
        <ImagePicker round crop value={f.image} onChange={(u) => setF({ ...f, image: u })} label="গ্রুপের ছবি" />
        <Field label="গ্রুপের নাম"><input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
        <Field label="ক্যাটাগরি"><SelectWithOther section="group" fieldKey="group_category" options={CATS} value={CATS.find((c) => c.label === f.category || c.value === f.category)?.value || f.category} title="গ্রুপ ক্যাটাগরি" onChange={(v, l) => setF({ ...f, category: CATS.some((c) => c.value === v) ? v : l })} /></Field>
        <Field label="বিবরণ"><input className="input" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
        <button type="submit" disabled={busy} className="btn btn-primary w-full">সংরক্ষণ করুন</button>
      </form>
      {isOwner && group.type !== 'pair' && (
        <RowGroup>
          <Row title="Invite Code চালু" desc="বন্ধ করলে কেউ কোড দিয়ে যুক্ত হতে পারবে না"><Toggle checked={group.inviteEnabled !== false} onChange={(v) => patch({ inviteEnabled: v })} label="Invite Code" /></Row>
          <Row title="যুক্ত হওয়ার পদ্ধতি" desc="অনুমোদন সহ নিরাপদ; সরাসরি যুক্ত হলে অনুমোদন লাগে না"><div className="w-40"><CustomSelect value={group.joinMode} options={[{ value: 'approval', label: 'অনুমোদন লাগবে' }, { value: 'direct', label: 'সরাসরি যুক্ত' }]} onChange={(v) => patch({ joinMode: v })} title="যুক্ত হওয়ার পদ্ধতি" /></div></Row>
          <Row title="কোডের মেয়াদ" desc="খালি রাখলে মেয়াদ নেই"><input type="date" className="input !w-40" value={group.inviteExpiresAt ? String(group.inviteExpiresAt).slice(0, 10) : ''} onChange={(e) => patch({ inviteExpiresAt: e.target.value ? new Date(`${e.target.value}T23:59:59`).toISOString() : null })} /></Row>
          <Row title="সদস্যরা লেনদেন যোগ করতে পারবে" desc="বন্ধ করলে শুধু Admin যোগ করতে পারবে"><Toggle checked={group.membersCanAdd !== false} onChange={(v) => patch({ membersCanAdd: v })} label="সদস্যরা লেনদেন যোগ" /></Row>
          <Row title="Invite Code" desc={group.inviteCode}><span className="flex gap-3"><button type="button" aria-label="কপি" onClick={() => copy(group.inviteCode)}><Copy className="h-4 w-4" /></button><button type="button" aria-label="নতুন কোড" disabled={busy} onClick={() => run(() => api.post(`/groups/${group._id}/regenerate-code`), 'নতুন কোড তৈরি হয়েছে')}><RefreshCw className="h-4 w-4" /></button></span></Row>
        </RowGroup>
      )}
      {isOwner && (
        <div className="card space-y-2 p-4 text-xs">
          <p className="text-sm font-bold">আর্কাইভ ও মুছে ফেলা</p>
          <p className="text-gray-500">গ্রুপ কখনো স্থায়ীভাবে মুছে ফেলা হয় না। আর্কাইভ বা "মুছুন" করলে নতুন লেনদেন বন্ধ হয়, কিন্তু সব লেনদেন, সদস্য ও Settlement-এর ইতিহাস সংরক্ষিত থাকে এবং আপনি আবার সক্রিয় করতে পারেন।</p>
          {group.status === 'active' ? <button type="button" className="btn btn-ghost w-full" onClick={() => setConfirm('archive')}>গ্রুপ আর্কাইভ করুন</button> : <button type="button" disabled={busy} className="btn btn-primary w-full" onClick={() => run(() => api.post(`/groups/${group._id}/restore`), 'গ্রুপ সক্রিয় হয়েছে')}>গ্রুপ সক্রিয় করুন</button>}
          {!archived || group.status === 'archived' ? <button type="button" className="btn btn-danger w-full" onClick={() => setConfirm('delete')}>গ্রুপ মুছে ফেলুন (ইতিহাস সংরক্ষিত)</button> : null}
        </div>
      )}
      {confirm === 'archive' && <ConfirmModal title="গ্রুপ আর্কাইভ করবেন?" message="নতুন লেনদেন বন্ধ হবে; ইতিহাস অক্ষত থাকবে এবং পরে সক্রিয় করা যাবে।" busy={busy} onClose={() => setConfirm(null)} onConfirm={() => run(() => api.post(`/groups/${group._id}/archive`), 'গ্রুপ আর্কাইভ হয়েছে')} />}
      {confirm === 'delete' && (
        <ConfirmModal title="গ্রুপ মুছে ফেলবেন?" message="গ্রুপটি তালিকা থেকে সরে যাবে, কিন্তু সব আর্থিক রেকর্ড সংরক্ষিত থাকবে (আপনি ও সদস্যরা ইতিহাস দেখতে পারবেন)। নিশ্চিত করতে গ্রুপের নাম লিখুন:" danger confirmText="মুছে ফেলুন" busy={busy} disabled={typed !== group.name} onClose={() => { setConfirm(null); setTyped('') }} onConfirm={() => run(() => api.del(`/groups/${group._id}`, { confirmName: typed }), 'গ্রুপ মুছে ফেলা হয়েছে', onDeleted)}>
          <input className="input" value={typed} onChange={(e) => setTyped(e.target.value)} placeholder={group.name} />
        </ConfirmModal>
      )}
    </div>
  )
}
