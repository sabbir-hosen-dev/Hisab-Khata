import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AlertTriangle, Bell, BookOpen, CheckCheck, HandCoins, PiggyBank, Trash2, UserPlus, Users, Wallet } from 'lucide-react'
import { Chips } from '../../components/ui/Form'
import { Empty, ErrorState, PageHeader, Skeleton } from '../../components/ui/Feedback'
import { notify } from '../../components/ui/toastApi'
import { api, errMsg } from '../../services/api'
import { invalidate, useQuery } from '../../lib/query'
import { fmtDateTime } from '../../utils/dates'
import { safeInternalPath } from '../../utils/url'

const ICON = { budget_warning: AlertTriangle, savings_goal: PiggyBank, debt_reminder: HandCoins, group_invite: UserPlus, friend_request: UserPlus, join_request: UserPlus, member_joined: Users, group_activity: Wallet, group_settlement: HandCoins, kitab_reminder: BookOpen }
const PAGE = 30
export default function NotificationsPage() {
  const nav = useNavigate()
  const [tab, setTab] = useState('all')
  const [limit, setLimit] = useState(PAGE)
  const q = useQuery(['notif', 'list', tab, limit], () => api.get('/notifications', { unread: tab === 'unread' ? 'true' : undefined, limit }))
  const items = q.data?.items || []
  const run = async (fn) => { try { await fn(); invalidate('notif') } catch (e) { notify.error(errMsg(e)) } }
  const open = (n) => { if (!n.read) run(() => api.post(`/notifications/${n._id}/read`)); const dest = safeInternalPath(n.link, ''); if (dest) nav(dest) }
  return (
    <div className="space-y-4">
      <PageHeader title="নোটিফিকেশন" action={q.data?.unread > 0 && <button type="button" className="btn btn-ghost !py-1.5 text-xs" onClick={() => run(() => api.post('/notifications/read-all'))}><CheckCheck className="h-4 w-4" />সব পড়া হয়েছে</button>} />
      <Chips options={[['all', 'সব'], ['unread', `অপঠিত${q.data ? ` (${q.data.unread})` : ''}`]]} value={tab} onChange={(v) => { setTab(v); setLimit(PAGE) }} />
      {q.error && !q.data ? <ErrorState error={q.error} onRetry={q.refetch} /> : q.loading ? <Skeleton /> : items.length === 0 ? <Empty icon={Bell} text="কোনো নোটিফিকেশন নেই।" /> : (
        <div className="space-y-2">{items.map((n) => { const I = ICON[n.type] || Bell
          return (
            <div key={n._id} className={`card flex items-start gap-3 p-3.5 ${n.read ? 'opacity-75' : 'border-brand-100 bg-brand-50/50 dark:bg-brand-900/10'}`}>
              <button type="button" onClick={() => open(n)} className="flex min-w-0 flex-1 items-start gap-3 text-start"><I className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" />
                <span className="min-w-0 flex-1"><span className="block text-sm font-bold">{n.title}</span><span className="block text-xs text-gray-600 dark:text-gray-400">{n.message}</span><span className="mt-1 block text-[10px] text-gray-400">{fmtDateTime(n.createdAt)}</span></span>
                {!n.read && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-rose-500" />}</button>
              <button type="button" aria-label="মুছুন" className="text-gray-400 hover:text-rose-600" onClick={() => run(() => api.del(`/notifications/${n._id}`))}><Trash2 className="h-4 w-4" /></button>
            </div>) })}</div>
      )}
      {q.data && q.data.total > items.length && <button type="button" className="btn btn-ghost w-full" onClick={() => setLimit((l) => l + PAGE)}>আরও দেখুন</button>}
    </div>
  )
}
