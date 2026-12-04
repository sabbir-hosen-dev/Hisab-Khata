import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { ChevronLeft } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { useGroupData } from '../../hooks/useGroups'
import Avatar from '../../components/ui/Avatar'
import { Badge, Empty, ErrorState, Skeleton } from '../../components/ui/Feedback'
import { Chips } from '../../components/ui/Form'
import GroupSummary from '../../components/groups/GroupSummary'
import LedgerList from '../../components/groups/LedgerList'
import MembersPanel from '../../components/groups/MembersPanel'
import EditRequestsPanel from '../../components/groups/EditRequestsPanel'
import GroupSettings from '../../components/groups/GroupSettings'
import GroupTxForm from '../../components/groups/GroupTxForm'
import GroupTxDetails from '../../components/groups/GroupTxDetails'
import { addDeposit, addExpense, addSettlement, reverseEntry, submitEditRequest } from '../../services/groups/groupService'
import { EXPENSE_CATEGORIES } from '../../constants/categories'

export default function GroupDetailPage() {
  const { gid } = useParams()
  const { user, profile } = useAuth()
  const d = useGroupData(gid, user.uid)
  const [params, setParams] = useSearchParams()
  const [tab, setTab] = useState('summary')
  const [form, setForm] = useState(null)
  const [sel, setSel] = useState(null)
  const opened = useRef(false)
  const nameOf = useCallback((u) => d.members.find((m) => m.userId === u)?.name || 'সদস্য', [d.members])
  const ctx = useMemo(() => ({ group: d.group, profile, members: d.members }), [d.group, profile, d.members])
  const archived = d.group?.status === 'archived'

  useEffect(() => {
    const add = params.get('add')
    if (!opened.current && add && ['deposit', 'expense', 'settlement'].includes(add) && d.me && d.group && !d.loading) {
      opened.current = true
      if (d.group.status !== 'archived') setForm({ type: add })
      setParams({}, { replace: true })
    }
  }, [params, d.me, d.group, d.loading, setParams])

  if (d.loading) return <Skeleton rows={4} h="h-24" />
  if (d.error) return <ErrorState error={d.error} onRetry={d.retry} />
  if (!d.group || !d.me) return <Empty text="এই গ্রুপ পাওয়া যায়নি, অথবা আপনি এর সদস্য নন।" action={<Link to="/groups" className="btn btn-primary">গ্রুপ তালিকা</Link>} />

  const pendingEdits = d.edits.filter((r) => r.status === 'pending').length
  const pendingJoins = d.joins.filter((j) => j.status === 'pending').length
  const tabs = [['summary', 'সারসংক্ষেপ'], ['ledger', 'লেনদেন'], ['members', `সদস্য${pendingJoins ? ` (${pendingJoins})` : ''}`], ['edits', `এডিট অনুরোধ${pendingEdits ? ` (${pendingEdits})` : ''}`], ...(d.isAdmin ? [['settings', 'সেটিংস']] : [])]
  const saveFor = { deposit: addDeposit, expense: addExpense, settlement: addSettlement }
  return (
    <div className="space-y-4">
      <Link to="/groups" className="no-print inline-flex items-center text-xs text-gray-500"><ChevronLeft className="h-4 w-4" />গ্রুপ তালিকা</Link>
      <div className="flex items-center gap-3">
        <Avatar src={d.group.photoURL} name={d.group.name} size="lg" />
        <div className="min-w-0 flex-1"><h2 className="truncate text-lg font-bold">{d.group.name}</h2><p className="truncate text-xs text-gray-500">{d.group.description}</p>
          <div className="mt-1 flex gap-1.5"><Badge tone="blue">{d.me.role}</Badge>{archived && <Badge>আর্কাইভ</Badge>}</div></div>
      </div>
      {!archived && (
        <div className="grid grid-cols-3 gap-2">
          <button type="button" className="btn btn-primary" onClick={() => setForm({ type: 'deposit' })}>+ জমা</button>
          <button type="button" className="btn btn-danger" onClick={() => setForm({ type: 'expense' })}>+ খরচ</button>
          <button type="button" className="btn btn-ghost" onClick={() => setForm({ type: 'settlement' })}>Settle</button>
        </div>
      )}
      <Chips options={tabs} value={tab} onChange={setTab} />
      {tab === 'summary' && <GroupSummary ledger={d.ledger} members={d.members} meId={user.uid} canAct={!archived} onSettle={(s) => setForm({ type: 'settlement', preset: s })} />}
      {tab === 'ledger' && <LedgerList entries={d.entries} ledger={d.ledger} nameOf={nameOf} onSelect={setSel} />}
      {tab === 'members' && <MembersPanel group={d.group} members={d.members} ledger={d.ledger} me={d.me} profile={profile} isAdmin={d.isAdmin} isOwner={d.isOwner} joins={d.joins} archived={archived} />}
      {tab === 'edits' && <EditRequestsPanel requests={d.edits} ctx={ctx} ledger={d.ledger} isAdmin={d.isAdmin} archived={archived} />}
      {tab === 'settings' && d.isAdmin && <GroupSettings group={d.group} isOwner={d.isOwner} />}
      {form && <GroupTxForm type={form.type} preset={form.preset} members={d.members} meId={user.uid} categories={EXPENSE_CATEGORIES} onSave={(p, k) => saveFor[form.type](ctx, p, k)} onClose={() => setForm(null)} />}
      {sel && <GroupTxDetails entry={sel} ledger={d.ledger} entries={d.entries} nameOf={nameOf} canReverse={d.isAdmin} archived={archived} onClose={() => setSel(null)} onReverse={(e, reason) => reverseEntry(ctx, e, reason)} onRequestEdit={(eff, f, reason) => submitEditRequest(ctx, { ...eff, id: sel.id }, f, reason)} />}
    </div>
  )
}
