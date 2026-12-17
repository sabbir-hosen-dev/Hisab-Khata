import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ChevronLeft, Plus } from 'lucide-react'
import Avatar from '../../components/ui/Avatar'
import { Badge, Empty, ErrorState, Skeleton } from '../../components/ui/Feedback'
import { Chips } from '../../components/ui/Form'
import GroupOverview from '../../components/groups/GroupOverview'
import GroupTransactions from '../../components/groups/GroupTransactions'
import MembersPanel from '../../components/groups/MembersPanel'
import GroupSettings from '../../components/groups/GroupSettings'
import GroupReports from '../../components/groups/GroupReports'
import GroupTxForm, { TYPE_LABEL } from '../../components/groups/GroupTxForm'
import GroupTxDetails from '../../components/groups/GroupTxDetails'
import { api } from '../../services/api'
import { useQuery } from '../../lib/query'
import { useApp } from '../../contexts/AppContext'
import { useMoney } from '../../hooks/useMoney'

const TABS = [['overview', 'সারসংক্ষেপ'], ['transactions', 'লেনদেন'], ['members', 'সদস্য'], ['reports', 'রিপোর্ট'], ['settings', 'সেটিংস']]
export default function GroupDetailPage() {
  const { gid } = useParams()
  const nav = useNavigate()
  const { settings } = useApp()
  const money = useMoney()
  const [params, setParams] = useSearchParams()
  const [tab, setTab] = useState(settings.groupPrefs.defaultTab)
  const [form, setForm] = useState(null)
  const [sel, setSel] = useState(null)
  const [addOpen, setAddOpen] = useState(false)
  const opened = useRef(false)
  const g = useQuery(['group', 'detail', gid], () => api.get(`/groups/${gid}`))
  const s = useQuery(['group', 'sum', gid], () => api.get(`/groups/${gid}/summary`))
  const group = g.data?.group
  const me = g.data?.me
  const members = g.data?.members || []
  const myStatus = members.find((m) => m.userId === me?.userId)?.status
  const canWrite = myStatus === 'active' && group?.status === 'active'
  const isAdmin = myStatus === 'active' && ['owner', 'admin'].includes(me?.role)
  const isOwner = myStatus === 'active' && me?.role === 'owner'
  const canAdd = canWrite && (group?.membersCanAdd !== false || isAdmin)
  const nameOf = useMemo(() => { const m = Object.fromEntries(members.map((x) => [x.userId, x.name])); return (u) => m[u] || 'সদস্য' }, [members])

  useEffect(() => {
    const add = params.get('add')
    if (!opened.current && add && g.data && s.data) {
      opened.current = true
      if (['deposit', 'expense', 'settlement'].includes(add) && canAdd) setForm({ type: add })
      setParams({}, { replace: true })
    }
  }, [params, g.data, s.data, canAdd, setParams])

  if (g.error && !g.data) return <ErrorState error={g.error} onRetry={g.refetch} />
  if (!group || !s.data) return s.error && !s.data ? <ErrorState error={s.error} onRetry={s.refetch} /> : <Skeleton rows={4} h="h-24" />
  const visibleTabs = TABS.filter(([k]) => k !== 'settings' || isAdmin)
  const addTypes = [['deposit', TYPE_LABEL.deposit], ['withdrawal', TYPE_LABEL.withdrawal], ['expense', TYPE_LABEL.expense], ['refund', TYPE_LABEL.refund], ['settlement', TYPE_LABEL.settlement], ...(isAdmin ? [['adjustment', TYPE_LABEL.adjustment]] : [])]
  return (
    <div className="space-y-4">
      <Link to="/groups" className="no-print inline-flex items-center text-xs text-gray-500"><ChevronLeft className="h-4 w-4 rtl:rotate-180" />গ্রুপ তালিকা</Link>
      <div className="flex items-center gap-3">
        <Avatar src={group.image} name={group.name} size="lg" />
        <div className="min-w-0 flex-1"><h2 className="truncate text-lg font-bold">{group.name}</h2><p className="truncate text-xs text-gray-500">{group.description}</p>
          <div className="mt-1 flex flex-wrap gap-1.5"><Badge tone="blue">{me.role}</Badge>{group.type === 'pair' && <Badge tone="green">দুজনের গ্রুপ</Badge>}{group.status === 'archived' && <Badge>আর্কাইভ</Badge>}{group.status === 'deleted' && <Badge tone="red">মুছে ফেলা</Badge>}{myStatus !== 'active' && <Badge tone="amber">শুধু ইতিহাস</Badge>}</div></div>
        <div className="hidden text-end sm:block"><p className="text-[11px] text-gray-500">ওয়ালেট</p><p className="text-lg font-bold text-brand-600">{money(s.data.wallet.balance)}</p></div>
      </div>
      {myStatus !== 'active' && <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800 dark:bg-amber-900/20 dark:text-amber-200">আপনি এখন এই গ্রুপের সক্রিয় সদস্য নন। আপনি ছেড়ে যাওয়া পর্যন্ত লেনদেনের ইতিহাস দেখতে পারবেন, কিন্তু কিছু যোগ বা পরিবর্তন করা যাবে না।</p>}
      {myStatus === 'active' && group.status !== 'active' && <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800 dark:bg-amber-900/20 dark:text-amber-200">এই গ্রুপ {group.status === 'archived' ? 'আর্কাইভ করা' : 'মুছে ফেলা'} — নতুন লেনদেন বন্ধ, ইতিহাস সংরক্ষিত।{isOwner ? ' সেটিংস থেকে আবার সক্রিয় করতে পারবেন।' : ''}</p>}
      {canAdd && (
        <div className="no-print grid grid-cols-3 gap-2">
          <button type="button" className="btn btn-primary" onClick={() => setForm({ type: 'deposit' })}>+ জমা</button>
          <button type="button" className="btn btn-danger" onClick={() => setForm({ type: 'expense' })}>+ খরচ</button>
          <button type="button" className="btn btn-ghost" onClick={() => setAddOpen(true)}><Plus className="h-4 w-4" />আরও</button>
        </div>
      )}
      <Chips options={visibleTabs} value={tab} onChange={setTab} />
      {tab === 'overview' && <GroupOverview summary={s.data} members={members} meId={me.userId} canAct={canAdd} onSettle={(x) => setForm({ type: 'settlement', preset: x })} />}
      {tab === 'transactions' && <GroupTransactions group={group} members={members} nameOf={nameOf} onSelect={setSel} />}
      {tab === 'members' && <MembersPanel group={group} members={members} summary={s.data} me={me} isAdmin={isAdmin} isOwner={isOwner} canWrite={canWrite} onLeft={() => nav('/groups', { replace: true })} />}
      {tab === 'reports' && <GroupReports group={group} nameOf={nameOf} />}
      {tab === 'settings' && isAdmin && <GroupSettings group={group} isOwner={isOwner} onDeleted={() => nav('/groups', { replace: true })} />}
      {addOpen && (
        <div role="dialog" aria-modal="true" aria-label="লেনদেনের ধরন" className="fixed inset-0 z-[60] flex items-end bg-black/50 sm:items-center sm:justify-center" onMouseDown={() => setAddOpen(false)}>
          <div className="sheet-in w-full space-y-2 rounded-t-2xl bg-white p-4 dark:bg-gray-900 sm:max-w-sm sm:rounded-2xl" style={{ paddingBottom: 'calc(var(--safe-b) + 16px)' }} onMouseDown={(e) => e.stopPropagation()}>
            <p className="text-sm font-bold">লেনদেনের ধরন</p>
            {addTypes.map(([k, l]) => <button key={k} type="button" className="btn btn-ghost w-full justify-start" onClick={() => { setAddOpen(false); setForm({ type: k }) }}>{l}</button>)}
          </div>
        </div>
      )}
      {form && <GroupTxForm type={form.type} group={group} members={members} summary={s.data} meId={me.userId} isAdmin={isAdmin} preset={form.preset} initial={form.initial} onClose={() => setForm(null)} />}
      {sel && !form && <GroupTxDetails tx={sel} group={group} nameOf={nameOf} canManage={isAdmin && group.status === 'active'} onEdit={() => { setForm({ type: sel.type, initial: sel }); setSel(null) }} onClose={() => setSel(null)} />}
    </div>
  )
}
