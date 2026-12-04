import { useState } from 'react'
import { Link } from 'react-router-dom'
import AuthShell from './AuthShell'
import { Field, ErrorBox } from '../../components/ui/Form'
import { authMessage, useAuth } from '../../contexts/AuthContext'

export default function ForgotPassword() {
  const { resetPassword } = useAuth()
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)
  const submit = async (e) => {
    e.preventDefault()
    if (!email.trim()) return setError('ইমেইল দিন।')
    setError(''); setBusy(true)
    try { await resetPassword(email); setSent(true) } catch (err) { setError(authMessage(err)) } finally { setBusy(false) }
  }
  return (
    <AuthShell title="পাসওয়ার্ড রিসেট" subtitle="ইমেইলে রিসেট লিংক পাঠানো হবে">
      <ErrorBox>{error}</ErrorBox>
      {sent ? <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">রিসেট লিংক পাঠানো হয়েছে। ইনবক্স (ও স্প্যাম) দেখুন।</p> : (
        <form onSubmit={submit} noValidate>
          <Field label="ইমেইল"><input type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
          <button type="submit" disabled={busy} className="btn btn-primary w-full">{busy ? 'পাঠানো হচ্ছে…' : 'রিসেট লিংক পাঠান'}</button>
        </form>
      )}
      <p className="text-center text-xs"><Link to="/login" className="font-semibold text-brand-600 hover:underline">লগইনে ফিরে যান</Link></p>
    </AuthShell>
  )
}
