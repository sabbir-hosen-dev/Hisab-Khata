import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import AuthShell from './AuthShell'
import { Field, ErrorBox } from '../../components/ui/Form'
import { authMessage, useAuth } from '../../contexts/AuthContext'
import { check, registerSchema } from '../../utils/validators'
import { safeInternalPath } from '../../utils/url'

export default function Register() {
  const { register } = useAuth()
  const nav = useNavigate()
  const loc = useLocation()
  const fLoc = loc.state?.from
  const from = safeInternalPath(`${fLoc?.pathname || ''}${fLoc?.search || ''}${fLoc?.hash || ''}`, '/')
  const [f, setF] = useState({ fullName: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (e) => {
    e.preventDefault()
    const v = check(registerSchema, f)
    if (!v.ok) return setError(v.error)
    setError(''); setBusy(true)
    try { await register(v.data.fullName, v.data.email, v.data.password); nav(from, { replace: true }) } catch (err) { setError(authMessage(err)) } finally { setBusy(false) }
  }
  return (
    <AuthShell title="নতুন অ্যাকাউন্ট" subtitle="ব্যক্তিগত ও যৌথ হিসাব শুরু করুন">
      <ErrorBox>{error}</ErrorBox>
      <form onSubmit={submit} noValidate>
        <Field label="পূর্ণ নাম"><input className="input" autoComplete="name" value={f.fullName} onChange={(e) => setF({ ...f, fullName: e.target.value })} /></Field>
        <Field label="ইমেইল"><input type="email" autoComplete="email" className="input" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
        <Field label="পাসওয়ার্ড" hint="কমপক্ষে ৬ অক্ষর"><input type="password" autoComplete="new-password" className="input" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></Field>
        <button type="submit" disabled={busy} className="btn btn-primary w-full">{busy ? 'তৈরি হচ্ছে…' : 'অ্যাকাউন্ট তৈরি করুন'}</button>
      </form>
      <p className="text-center text-xs text-gray-500">ইতিমধ্যে অ্যাকাউন্ট আছে? <Link to="/login" state={loc.state} className="font-semibold text-brand-600 hover:underline">লগইন করুন</Link></p>
    </AuthShell>
  )
}
