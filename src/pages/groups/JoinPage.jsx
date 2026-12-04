import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { lookupInvite, requestJoin } from '../../services/groups/groupService'
import { errMsg } from '../../services/firebase/guard'
import { ErrorBox } from '../../components/ui/Form'
import { Skeleton } from '../../components/ui/Feedback'

export default function JoinPage() {
  const { code } = useParams()
  const { profile } = useAuth()
  const [group, setGroup] = useState(null)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)
  const [busy, setBusy] = useState(false)
  useEffect(() => { let alive = true; lookupInvite(code).then((g) => alive && setGroup(g)).catch((e) => alive && setError(errMsg(e))); return () => { alive = false } }, [code])
  const join = async () => { setBusy(true); setError(''); try { await requestJoin(profile, code); setDone(true) } catch (e) { setError(errMsg(e)) } finally { setBusy(false) } }
  if (!group && !error) return <Skeleton rows={1} h="h-32" />
  return (
    <div className="card mx-auto max-w-md space-y-3 p-6 text-center">
      <h2 className="text-lg font-bold">গ্রুপে যোগ দিন</h2>
      {group && <p className="text-sm">"<b>{group.groupName}</b>" গ্রুপে যুক্ত হওয়ার আমন্ত্রণ</p>}
      <ErrorBox>{error}</ErrorBox>
      {done ? <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">অনুরোধ পাঠানো হয়েছে। Owner/Admin গ্রহণ করলে আপনি সদস্য হবেন।</p> : group && <button type="button" disabled={busy} className="btn btn-primary w-full" onClick={join}>{busy ? 'পাঠানো হচ্ছে…' : 'যোগ দেওয়ার অনুরোধ পাঠান'}</button>}
      <Link to="/groups" className="block text-xs font-semibold text-brand-600">গ্রুপ তালিকায় যান</Link>
    </div>
  )
}
