import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ErrorBox } from '../../components/ui/Form'
import { notify } from '../../components/ui/toastApi'
import { api, errMsg } from '../../services/api'
import { invalidate } from '../../lib/query'

export default function JoinPage() {
  const { code } = useParams()
  const nav = useNavigate()
  const [error, setError] = useState('')
  const [done, setDone] = useState(null)
  const [busy, setBusy] = useState(false)
  const join = async () => {
    setBusy(true); setError('')
    try { const r = await api.post('/groups/join', { code }); invalidate('group', 'dash'); if (r.status === 'joined') { notify.success('গ্রুপে যুক্ত হয়েছেন'); nav(`/groups/${r.groupId}`, { replace: true }) } else setDone(r) } catch (e) { setError(errMsg(e)) } finally { setBusy(false) }
  }
  return (
    <div className="card mx-auto max-w-md space-y-3 p-6 text-center">
      <h2 className="text-lg font-bold">গ্রুপে যোগ দিন</h2>
      <p className="text-sm text-gray-600 dark:text-gray-300">Invite Code: <b className="font-mono tracking-widest">{code}</b></p>
      <ErrorBox>{error}</ErrorBox>
      {done ? <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">"{done.groupName}" গ্রুপে অনুরোধ পাঠানো হয়েছে। Owner/Admin গ্রহণ করলে আপনি সদস্য হবেন।</p> : <button type="button" disabled={busy} className="btn btn-primary w-full" onClick={join}>{busy ? 'পাঠানো হচ্ছে…' : 'যোগ দেওয়ার অনুরোধ পাঠান'}</button>}
      <Link to="/groups" className="block text-xs font-semibold text-brand-600">গ্রুপ তালিকায় যান</Link>
    </div>
  )
}
