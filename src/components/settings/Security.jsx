import { useState } from 'react'
import { Fingerprint, Laptop, Lock, ShieldCheck } from 'lucide-react'
import Modal, { ConfirmModal } from '../ui/Modal'
import CustomSelect from '../ui/CustomSelect'
import { ErrorBox, Field, Row, RowGroup, Toggle } from '../ui/Form'
import { Badge, ErrorState, Section } from '../ui/Feedback'
import { notify } from '../ui/toastApi'
import { useAuth } from '../../contexts/AuthContext'
import { useLock } from '../../contexts/LockContext'
import { api, errMsg } from '../../services/api'
import { invalidate, useQuery } from '../../lib/query'
import { biometricAvailable, biometricRegistered, disableLock, getLockMinutes, registerBiometric, removeBiometric, setLockMinutes, setPin, verifyPin } from '../../lib/appLock'
import { fmtDateTime } from '../../utils/dates'
import { Select } from './common'

export default function Security() {
  const { logout, emailVerified } = useAuth()
  const lock = useLock()
  const sessions = useQuery(['sessions'], () => api.get('/me/sessions'))
  const [modal, setModal] = useState(null)
  const [p, setP] = useState({ a: '', b: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [bioOk, setBioOk] = useState(null)
  const [bio, setBio] = useState(biometricRegistered())
  const me = (() => { try { return localStorage.getItem('hk_device') } catch { return '' } })()
  const close = () => { setModal(null); setP({ a: '', b: '' }); setError('') }
  const enable = async () => {
    if (p.a !== p.b) return setError('দুটি PIN মিলছে না।')
    setBusy(true)
    try { await setPin(p.a); lock.refresh(); notify.success('অ্যাপ লক চালু হয়েছে'); close() } catch (e) { setError(e.message) } finally { setBusy(false) }
  }
  const disable = async () => {
    setBusy(true)
    try { if (!(await verifyPin(p.a))) { setError('PIN সঠিক নয়।'); return } disableLock(); setBio(false); lock.refresh(); notify.success('অ্যাপ লক বন্ধ হয়েছে'); close() } finally { setBusy(false) }
  }
  const toggleBio = async (v) => {
    try {
      if (v) { if (bioOk === null) setBioOk(await biometricAvailable()); if (!(await biometricAvailable())) return notify.error('এই ডিভাইসে বায়োমেট্রিক সমর্থিত নয়।'); await registerBiometric('hisab-khata'); setBio(true); notify.success('বায়োমেট্রিক আনলক চালু হয়েছে') } else { removeBiometric(); setBio(false) }
    } catch { notify.error('বায়োমেট্রিক চালু করা যায়নি।') }
  }
  const signOutAll = async () => { setBusy(true); try { await api.post('/me/revoke-sessions'); notify.success('সব ডিভাইস থেকে লগআউট করা হয়েছে'); await logout() } catch (e) { notify.error(errMsg(e)); setBusy(false) } }
  const forget = async (id) => { try { await api.del(`/me/sessions/${id}`); invalidate('sessions') } catch (e) { notify.error(errMsg(e)) } }
  return (
    <div className="space-y-3">
      <RowGroup>
        <Row icon={Lock} title="অ্যাপ লক (PIN)" desc="এই ডিভাইসে অ্যাপ খুলতে PIN লাগবে। এটি অ্যাকাউন্ট পাসওয়ার্ড নয়।"><Toggle checked={lock.enabled} onChange={(v) => setModal(v ? 'pin' : 'unpin')} label="অ্যাপ লক" /></Row>
        {lock.enabled && <Row title="অটো-লক" desc="অ্যাপ ব্যাকগ্রাউন্ডে থাকলে"><Select><CustomSelect value={String(getLockMinutes())} title="অটো-লক" onChange={(v) => { setLockMinutes(Number(v)); lock.refresh() }} options={[{ value: '0', label: 'সাথে সাথে' }, { value: '1', label: '১ মিনিট' }, { value: '5', label: '৫ মিনিট' }, { value: '15', label: '১৫ মিনিট' }]} /></Select></Row>}
        {lock.enabled && <Row icon={Fingerprint} title="বায়োমেট্রিক আনলক" desc="ডিভাইসের ফিঙ্গারপ্রিন্ট/ফেস লক (সমর্থিত হলে)"><Toggle checked={bio} onChange={toggleBio} label="বায়োমেট্রিক" /></Row>}
        {lock.enabled && <Row title="এখনই লক করুন" onClick={lock.lockNow} />}
        <Row icon={ShieldCheck} title="ইমেইল যাচাই" desc={emailVerified ? 'যাচাইকৃত' : 'প্রোফাইল থেকে যাচাই করুন'}>{emailVerified ? <Badge tone="green">যাচাইকৃত</Badge> : <Badge tone="amber">বাকি</Badge>}</Row>
      </RowGroup>
      <Section title="সক্রিয় ডিভাইস">
        <RowGroup>
          {sessions.error && !sessions.data ? <ErrorState error={sessions.error} onRetry={sessions.refetch} /> : (sessions.data?.items || []).map((s) => (
            <Row key={s.deviceId} icon={Laptop} title={`${s.platform || 'ডিভাইস'}${s.deviceId === me ? ' (এই ডিভাইস)' : ''}`} desc={`${String(s.label).slice(0, 60)} • ${fmtDateTime(s.lastSeenAt)}`}>{s.deviceId !== me && <button type="button" className="text-xs text-gray-500 underline" onClick={() => forget(s.deviceId)}>তালিকা থেকে সরান</button>}</Row>
          ))}
          <Row title="সব ডিভাইস থেকে লগআউট" desc="প্রতিটি ডিভাইসে আবার লগইন করতে হবে" onClick={() => setModal('all')} />
        </RowGroup>
      </Section>
      <div className="card space-y-1.5 p-4 text-xs text-gray-600 dark:text-gray-400">
        <p className="text-sm font-bold">গোপনীয়তা</p>
        <p>• আপনার ব্যক্তিগত হিসাব ও হিসাব কিতাব শুধু আপনিই দেখতে পারেন।</p>
        <p>• গ্রুপে শুধু সক্রিয় সদস্যরা লেনদেন দেখেন; সদস্যদের ইমেইল অন্যদের দেখানো হয় না।</p>
        <p>• ছবি ImgBB-তে আপলোড হয়; পাসওয়ার্ড, কার্ড বা NID-এর মতো সংবেদনশীল ছবি আপলোড করবেন না।</p>
      </div>
      {modal === 'pin' && (
        <Modal title="PIN সেট করুন" onClose={busy ? undefined : close}><ErrorBox>{error}</ErrorBox>
          <Field label="নতুন PIN (৪–৮ সংখ্যা)"><input type="password" inputMode="numeric" className="input" maxLength={8} value={p.a} onChange={(e) => setP({ ...p, a: e.target.value.replace(/\D/g, '') })} /></Field>
          <Field label="আবার লিখুন"><input type="password" inputMode="numeric" className="input" maxLength={8} value={p.b} onChange={(e) => setP({ ...p, b: e.target.value.replace(/\D/g, '') })} /></Field>
          <button type="button" className="btn btn-primary w-full" disabled={busy || p.a.length < 4} onClick={enable}>চালু করুন</button></Modal>
      )}
      {modal === 'unpin' && (
        <Modal title="অ্যাপ লক বন্ধ করুন" onClose={busy ? undefined : close}><ErrorBox>{error}</ErrorBox>
          <Field label="বর্তমান PIN"><input type="password" inputMode="numeric" className="input" maxLength={8} value={p.a} onChange={(e) => setP({ ...p, a: e.target.value.replace(/\D/g, '') })} /></Field>
          <button type="button" className="btn btn-danger w-full" disabled={busy || p.a.length < 4} onClick={disable}>বন্ধ করুন</button></Modal>
      )}
      {modal === 'all' && <ConfirmModal title="সব ডিভাইস থেকে লগআউট?" message="এই ডিভাইসসহ সব জায়গা থেকে আপনি সাইন আউট হয়ে যাবেন।" danger confirmText="লগআউট করুন" busy={busy} onClose={close} onConfirm={signOutAll} />}
    </div>
  )
}
