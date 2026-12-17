import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Plus, UserPlus } from 'lucide-react'
import Modal from '../../components/ui/Modal'
import Avatar from '../../components/ui/Avatar'
import ImagePicker from '../../components/ui/ImagePicker'
import SelectWithOther from '../../components/ui/SelectWithOther'
import FriendsPanel from '../../components/groups/FriendsPanel'
import { Chips, ErrorBox, Field } from '../../components/ui/Form'
import { Badge, Empty, ErrorState, PageHeader, Section, Skeleton } from '../../components/ui/Feedback'
import { notify } from '../../components/ui/toastApi'
import { api, errMsg } from '../../services/api'
import { invalidate, useQuery } from '../../lib/query'
import { useMoney } from '../../hooks/useMoney'
import { useT } from '../../hooks/useT'
import { check, groupSchema } from '../../utils/validators'
import { newKey, toNum } from '../../utils/format'

const CATS = [['friends', 'বন্ধু'], ['family', 'পরিবার'], ['mess', 'মেস / বাসা'], ['travel', 'ভ্রমণ'], ['business', 'ব্যবসা']].map(([value, label]) => ({ value, label }))

function GroupCard({ g }) {
  const money = useMoney()
  return (
    <Link to={`/groups/${g._id}`} className={`card flex items-center justify-between gap-3 p-4 transition hover:shadow-md ${g.status !== 'active' || g.former ? 'opacity-80' : ''}`}>
      <div className="flex min-w-0 items-center gap-3"><Avatar src={g.image} name={g.name} size="lg" />
        <div className="min-w-0"><h3 className="truncate text-sm font-bold">{g.name}</h3><p className="text-xs text-gray-500">{g.memberCount} জন সদস্য{g.type === 'pair' ? ' • দুজনের গ্রুপ' : ''}</p>
          <div className="mt-1 flex flex-wrap gap-1.5"><Badge tone="blue">{g.myRole}</Badge>{g.status === 'archived' && <Badge>আর্কাইভ</Badge>}{g.status === 'deleted' && <Badge tone="red">মুছে ফেলা</Badge>}{g.former && <Badge tone="amber">শুধু ইতিহাস</Badge>}</div></div></div>
      <div className="text-end"><p className="text-[11px] text-gray-500">ওয়ালেট</p><p className="text-sm font-bold text-brand-600">{money(g.wallet)}</p><p className={`text-[11px] font-semibold ${g.me.net >= 0 ? 'text-brand-600' : 'text-rose-600'}`}>{g.me.net >= 0 ? 'পাবো' : 'দেবো'} {money(Math.abs(g.me.net))}</p></div>
    </Link>
  )
}

export default function GroupsPage() {
  const t = useT()
  const nav = useNavigate()
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') === 'friends' ? 'friends' : 'groups'
  const list = useQuery(['group', 'list'], () => api.get('/groups', { include: 'deleted' }))
  const reqs = useQuery(['group', 'my-requests'], () => api.get('/groups/my-requests'))
  const friends = useQuery(['friends'], () => api.get('/friends'))
  const [modal, setModal] = useState(null)
  const [f, setF] = useState({ name: '', description: '', image: '', category: 'friends', initialBalance: '' })
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const key = useState(() => newKey('gr'))[0]
  const close = () => { setModal(null); setError('') }
  const create = async (e) => {
    e.preventDefault()
    const v = check(groupSchema, f)
    if (!v.ok) return setError(v.error)
    setError(''); setBusy(true)
    try { const r = await api.post('/groups', { clientId: key, name: f.name.trim(), description: f.description, image: f.image, category: f.category, initialBalance: toNum(f.initialBalance) || undefined }); invalidate('group', 'dash', 'cv'); notify.success('গ্রুপ তৈরি হয়েছে'); nav(`/groups/${r.item._id}`) } catch (err) { setError(errMsg(err)); setBusy(false) }
  }
  const join = async (e) => {
    e.preventDefault()
    if (code.trim().length < 6) return setError('সঠিক Invite Code দিন।')
    setError(''); setBusy(true)
    try { const r = await api.post('/groups/join', { code: code.trim() }); invalidate('group', 'dash'); notify.success(r.status === 'joined' ? `"${r.groupName}" গ্রুপে যুক্ত হয়েছেন` : `"${r.groupName}" গ্রুপে অনুরোধ পাঠানো হয়েছে`); setCode(''); close(); if (r.status === 'joined') nav(`/groups/${r.groupId}`) } catch (err) { setError(errMsg(err)) } finally { setBusy(false) }
  }
  const items = list.data?.items || []
  const current = items.filter((g) => !g.former && g.status === 'active')
  const archived = items.filter((g) => !g.former && g.status !== 'active')
  const former = items.filter((g) => g.former)
  const incoming = friends.data?.incoming.length || 0
  return (
    <div className="space-y-4">
      <PageHeader title={t('groups')} desc="বন্ধু, পরিবার বা রুমমেটদের সাথে যৌথ হিসাব" action={tab === 'groups' && <div className="flex gap-2"><button type="button" className="btn btn-ghost" onClick={() => setModal('join')}><UserPlus className="h-4 w-4" />যোগ দিন</button><button type="button" className="btn btn-primary" onClick={() => setModal('create')}><Plus className="h-4 w-4" />নতুন</button></div>} />
      <Chips options={[['groups', 'গ্রুপ'], ['friends', `বন্ধু${incoming ? ` (${incoming})` : ''}`]]} value={tab} onChange={(k) => setParams(k === 'friends' ? { tab: 'friends' } : {})} />
      {tab === 'friends' ? <FriendsPanel /> : (
        <>
          {(reqs.data?.items || []).length > 0 && <div className="card p-3 text-xs text-gray-600">অপেক্ষমাণ Join Request: {reqs.data.items.map((r) => r.groupId).length}টি — গ্রুপের Owner/Admin গ্রহণ করলে আপনি সদস্য হবেন।</div>}
          {list.error && !list.data ? <ErrorState error={list.error} onRetry={list.refetch} /> : list.loading ? <Skeleton rows={3} h="h-20" /> : current.length === 0 && archived.length === 0 && former.length === 0 ? <Empty text="আপনি এখনো কোনো গ্রুপে যুক্ত নন। নতুন গ্রুপ তৈরি করুন অথবা Invite Code দিয়ে যোগ দিন।" /> : (
            <>
              <div className="space-y-2.5">{current.map((g) => <GroupCard key={g._id} g={g} />)}</div>
              {archived.length > 0 && <Section title="আর্কাইভ / মুছে ফেলা (ইতিহাস সংরক্ষিত)"><div className="space-y-2.5">{archived.map((g) => <GroupCard key={g._id} g={g} />)}</div></Section>}
              {former.length > 0 && <Section title="যে গ্রুপ ছেড়েছেন (শুধু ইতিহাস)"><div className="space-y-2.5">{former.map((g) => <GroupCard key={g._id} g={g} />)}</div></Section>}
            </>
          )}
        </>
      )}
      {modal === 'create' && (
        <Modal title="নতুন গ্রুপ তৈরি করুন" onClose={busy ? undefined : close}>
          <form onSubmit={create} noValidate><ErrorBox>{error}</ErrorBox>
            <ImagePicker round crop value={f.image} onChange={(u) => setF({ ...f, image: u })} label="গ্রুপের ছবি (ঐচ্ছিক)" />
            <Field label="গ্রুপের নাম *"><input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="যেমন: মেস বাজার হিসাব" /></Field>
            <Field label="ক্যাটাগরি"><SelectWithOther section="group" fieldKey="group_category" options={CATS} value={CATS.find((c) => c.value === f.category || c.label === f.category)?.value || f.category} title="গ্রুপ ক্যাটাগরি" onChange={(v, l) => setF({ ...f, category: CATS.some((c) => c.value === v) ? v : l })} /></Field>
            <Field label="বিবরণ"><input className="input" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
            <Field label="প্রাথমিক ওয়ালেট ব্যালেন্স (ঐচ্ছিক)" hint="আপনার নামে একটি জমা হিসেবে যুক্ত হবে"><input className="input" inputMode="decimal" value={f.initialBalance} onChange={(e) => setF({ ...f, initialBalance: e.target.value.replace(/[^0-9.]/g, '') })} /></Field>
            <button type="submit" disabled={busy} className="btn btn-primary w-full">{busy ? 'তৈরি হচ্ছে…' : 'গ্রুপ তৈরি করুন'}</button></form>
        </Modal>
      )}
      {modal === 'join' && (
        <Modal title="Invite Code দিয়ে যোগ দিন" onClose={busy ? undefined : close}>
          <form onSubmit={join} noValidate><ErrorBox>{error}</ErrorBox>
            <Field label="Invite Code" hint="অনুমোদন প্রয়োজন হলে Owner/Admin গ্রহণ করার পর আপনি সদস্য হবেন।"><input className="input text-center font-mono uppercase tracking-widest" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} maxLength={12} autoCapitalize="characters" /></Field>
            <button type="submit" disabled={busy} className="btn btn-primary w-full">{busy ? 'পাঠানো হচ্ছে…' : 'যোগ দিন'}</button></form>
        </Modal>
      )}
      <span className="hidden">{key}</span>
    </div>
  )
}
