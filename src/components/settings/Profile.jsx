import { useState } from 'react'
import { BadgeCheck, KeyRound, Mail, Trash2 } from 'lucide-react'
import Avatar from '../ui/Avatar'
import Modal, { ConfirmModal } from '../ui/Modal'
import ImagePicker from '../ui/ImagePicker'
import { ErrorBox, Field, Row, RowGroup } from '../ui/Form'
import { Badge } from '../ui/Feedback'
import { notify } from '../ui/toastApi'
import { authMessage, useAuth } from '../../contexts/AuthContext'
import { useApp } from '../../contexts/AppContext'
import { api, errMsg } from '../../services/api'
import { fmtDateTime } from '../../utils/dates'

export default function Profile() {
  const { profile, saveProfile } = useApp()
  const auth = useAuth()
  const [f, setF] = useState({ fullName: profile?.fullName || '', phone: profile?.phone || '', photoURL: profile?.photoURL || '' })
  const [busy, setBusy] = useState(false)
  const [modal, setModal] = useState(null) // 'email' | 'password' | 'delete'
  const [m, setM] = useState({ pw: '', pw2: '', email: '', confirm: '' })
  const [error, setError] = useState('')
  const close = () => { setModal(null); setError(''); setM({ pw: '', pw2: '', email: '', confirm: '' }) }

  const save = async (e) => {
    e.preventDefault()
    if (f.fullName.trim().length < 2) return notify.error('নাম কমপক্ষে ২ অক্ষর হতে হবে।')
    if (!/^[0-9+\-\s]*$/.test(f.phone)) return notify.error('ফোন নম্বর সঠিক নয়।')
    setBusy(true)
    try { await saveProfile({ fullName: f.fullName.trim(), phone: f.phone.trim(), photoURL: f.photoURL }); notify.success('প্রোফাইল আপডেট হয়েছে') } catch (err) { notify.error(errMsg(err)) } finally { setBusy(false) }
  }
  const run = async (fn, ok) => { setBusy(true); setError(''); try { await fn(); notify.success(ok); close() } catch (err) { setError(authMessage(err) || errMsg(err)) } finally { setBusy(false) } }
  const verify = async () => { try { await auth.sendVerification(); notify.success('যাচাই লিংক ইমেইলে পাঠানো হয়েছে') } catch (e) { notify.error(authMessage(e)) } }
  const remove = async () => {
    setBusy(true); setError('')
    try {
      if (auth.hasPassword) await auth.reauthPassword(m.pw); else await auth.reauthGoogle()
      await api.del('/me', { confirm: 'DELETE' })
      notify.success('অ্যাকাউন্ট মুছে ফেলা হয়েছে')
      await auth.logout()
    } catch (e) { setError(e?.code ? authMessage(e) : errMsg(e)); setBusy(false) }
  }
  return (
    <div className="space-y-3">
      <form onSubmit={save} className="card p-4" noValidate>
        <div className="mb-3 flex items-center gap-3"><Avatar src={f.photoURL} name={f.fullName} size="xl" /><div className="min-w-0"><p className="truncate text-base font-bold">{profile?.fullName || ''}</p><p className="truncate text-xs text-gray-500">{profile?.email || ''}</p></div></div>
        <ImagePicker round crop value={f.photoURL} onChange={(u) => setF({ ...f, photoURL: u })} label="প্রোফাইল ছবি (ক্রপ ও জুম করা যাবে)" />
        <Field label="পূর্ণ নাম"><input className="input" value={f.fullName} onChange={(e) => setF({ ...f, fullName: e.target.value })} /></Field>
        <Field label="ফোন (ঐচ্ছিক)"><input className="input" inputMode="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field>
        <button type="submit" disabled={busy} className="btn btn-primary w-full">{busy ? 'সংরক্ষণ হচ্ছে…' : 'প্রোফাইল সংরক্ষণ করুন'}</button>
      </form>
      <RowGroup>
        <Row icon={Mail} title="ইমেইল" desc={profile?.email || ''}>{auth.emailVerified ? <Badge tone="green"><BadgeCheck className="me-0.5 inline h-3 w-3" />যাচাইকৃত</Badge> : <button type="button" className="btn btn-ghost !px-3 !py-1.5 text-xs" onClick={verify}>যাচাই করুন</button>}</Row>
        {auth.hasPassword && <Row icon={Mail} title="ইমেইল পরিবর্তন" desc="নতুন ঠিকানায় যাচাই লিংক যাবে" onClick={() => setModal('email')} />}
        {auth.hasPassword && <Row icon={KeyRound} title="পাসওয়ার্ড পরিবর্তন" onClick={() => setModal('password')} />}
        <Row title="লগইন পদ্ধতি" desc={[auth.hasPassword && 'ইমেইল/পাসওয়ার্ড', auth.isGoogle && 'Google'].filter(Boolean).join(' + ')} />
        <Row title="অ্যাকাউন্ট তৈরি" desc={fmtDateTime(auth.createdAt)} />
        <Row title="সর্বশেষ সাইন ইন" desc={fmtDateTime(auth.lastSignIn)} />
      </RowGroup>
      <RowGroup><Row icon={Trash2} title="অ্যাকাউন্ট ডিলিট" desc="সব ব্যক্তিগত ডেটা স্থায়ীভাবে মুছে যাবে" onClick={() => setModal('delete')} /></RowGroup>
      {modal === 'email' && (
        <Modal title="ইমেইল পরিবর্তন" onClose={busy ? undefined : close}><ErrorBox>{error}</ErrorBox>
          <Field label="নতুন ইমেইল"><input type="email" className="input" value={m.email} onChange={(e) => setM({ ...m, email: e.target.value })} /></Field>
          <Field label="বর্তমান পাসওয়ার্ড"><input type="password" className="input" value={m.pw} onChange={(e) => setM({ ...m, pw: e.target.value })} /></Field>
          <button type="button" disabled={busy || !m.email || !m.pw} className="btn btn-primary w-full" onClick={() => run(() => auth.changeEmail(m.pw, m.email), 'নতুন ইমেইলে যাচাই লিংক পাঠানো হয়েছে')}>যাচাই লিংক পাঠান</button></Modal>
      )}
      {modal === 'password' && (
        <Modal title="পাসওয়ার্ড পরিবর্তন" onClose={busy ? undefined : close}><ErrorBox>{error}</ErrorBox>
          <Field label="বর্তমান পাসওয়ার্ড"><input type="password" autoComplete="current-password" className="input" value={m.pw} onChange={(e) => setM({ ...m, pw: e.target.value })} /></Field>
          <Field label="নতুন পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)"><input type="password" autoComplete="new-password" className="input" value={m.pw2} onChange={(e) => setM({ ...m, pw2: e.target.value })} /></Field>
          <button type="button" disabled={busy || !m.pw || m.pw2.length < 6} className="btn btn-primary w-full" onClick={() => run(() => auth.changePassword(m.pw, m.pw2), 'পাসওয়ার্ড পরিবর্তন হয়েছে')}>পরিবর্তন করুন</button></Modal>
      )}
      {modal === 'delete' && (
        <ConfirmModal title="অ্যাকাউন্ট মুছে ফেলবেন?" message="আপনার সব ব্যক্তিগত হিসাব, হিসাব কিতাব ও সেটিংস স্থায়ীভাবে মুছে যাবে। গ্রুপে থাকা আপনার লেনদেন অন্য সদস্যদের জন্য অক্ষত থাকবে। আপনি কোনো গ্রুপের Owner হলে আগে মালিকানা হস্তান্তর করতে হবে।" danger confirmText="চিরতরে মুছুন" busy={busy} disabled={m.confirm !== 'DELETE' || (auth.hasPassword && !m.pw)} onClose={close} onConfirm={remove}>
          <ErrorBox>{error}</ErrorBox>
          {auth.hasPassword ? <Field label="পাসওয়ার্ড দিয়ে নিশ্চিত করুন"><input type="password" className="input" value={m.pw} onChange={(e) => setM({ ...m, pw: e.target.value })} /></Field> : <p className="mb-3 text-xs text-gray-500">Google দিয়ে আবার সাইন ইন নিশ্চিত করতে বলা হবে।</p>}
          <Field label="নিশ্চিত করতে DELETE লিখুন"><input className="input" value={m.confirm} onChange={(e) => setM({ ...m, confirm: e.target.value })} /></Field>
        </ConfirmModal>
      )}
    </div>
  )
}
