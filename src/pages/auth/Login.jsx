import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import AuthShell from './AuthShell'
import { Field, ErrorBox } from '../../components/ui/Form'
import { authMessage, useAuth } from '../../contexts/AuthContext'
import { check, loginSchema } from '../../utils/validators'
import { safeInternalPath } from '../../utils/url'

export default function Login() {
  const { loginEmail, loginGoogle } = useAuth()
  const nav = useNavigate()
  const loc = useLocation()
  const fLoc = loc.state?.from
  const from = safeInternalPath(`${fLoc?.pathname || ''}${fLoc?.search || ''}${fLoc?.hash || ''}`, '/')
  const [f, setF] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const run = async (fn) => { setError(''); setBusy(true); try { await fn(); nav(from, { replace: true }) } catch (e) { setError(authMessage(e)) } finally { setBusy(false) } }
  const submit = (e) => {
    e.preventDefault()
    const v = check(loginSchema, f)
    if (!v.ok) return setError(v.error)
    run(() => loginEmail(v.data.email, v.data.password))
  }
  return (
    <AuthShell title="হিসাব খাতা" subtitle="তোমার হিসাব, তোমার নিয়ন্ত্রণে">
      <ErrorBox>{error}</ErrorBox>
      <form onSubmit={submit} noValidate>
        <Field label="ইমেইল"><input type="email" autoComplete="email" className="input" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} placeholder="example@email.com" /></Field>
        <Field label="পাসওয়ার্ড"><input type="password" autoComplete="current-password" className="input" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} placeholder="••••••••" /></Field>
        <div className="mb-4 text-right text-xs"><Link to="/forgot-password" className="text-brand-600 hover:underline">পাসওয়ার্ড ভুলে গেছেন?</Link></div>
        <button type="submit" disabled={busy} className="btn btn-primary w-full">{busy ? 'লগইন হচ্ছে…' : 'লগইন করুন'}</button>
      </form>
      <div className="flex items-center gap-3 text-xs text-gray-400"><span className="h-px flex-1 bg-gray-200 dark:bg-gray-800" />অথবা<span className="h-px flex-1 bg-gray-200 dark:bg-gray-800" /></div>
      <button type="button" disabled={busy} onClick={() => run(loginGoogle)} className="btn btn-ghost w-full">Google দিয়ে চালিয়ে যান</button>
      <p className="text-center text-xs text-gray-500">নতুন ব্যবহারকারী? <Link to="/register" state={loc.state} className="font-semibold text-brand-600 hover:underline">রেজিস্টার করুন</Link></p>
    </AuthShell>
  )
}
