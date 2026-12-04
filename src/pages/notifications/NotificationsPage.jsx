import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell, CheckCheck, HandCoins, PiggyBank, Users, AlertTriangle, Wallet } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { useNotifications } from '../../hooks/useNotifications'
import { markAllRead, markRead } from '../../services/notifications/notificationService'
import { Chips } from '../../components/ui/Form'
import { Empty, ErrorState, Skeleton } from '../../components/ui/Feedback'
import { fmtDateTime } from '../../utils/dates'

const ICON = { budget_warning: AlertTriangle, savings_completed: PiggyBank, deposit: Wallet, expense: HandCoins, settlement: HandCoins }
export default function NotificationsPage() {
  const { user, profile } = useAuth()
  const nav = useNavigate()
  const n = useNotifications(user.uid, profile?.notificationPrefs)
  const [tab, setTab] = useState('all')
  if (n.error) return <ErrorState error={n.error} onRetry={n.retry} />
  const list = tab === 'unread' ? n.items.filter((x) => !x.read) : n.items
  const open = async (x) => { if (!x.read) markRead(x.id).catch(() => {}); if (x.link) nav(x.link) }
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between"><h2 className="text-lg font-bold">নোটিফিকেশন</h2>
        {n.unread > 0 && <button type="button" className="btn btn-ghost !py-1.5 text-xs" onClick={() => markAllRead(n.items).catch(() => {})}><CheckCheck className="h-4 w-4" />সব পড়া হয়েছে</button>}</div>
      <Chips options={[['all', 'সব'], ['unread', `অপঠিত (${n.unread})`]]} value={tab} onChange={setTab} />
      {n.loading ? <Skeleton /> : list.length === 0 ? <Empty text="কোনো নোটিফিকেশন নেই।" /> : (
        <div className="space-y-2">{list.map((x) => { const I = ICON[x.type] || (x.groupId ? Users : Bell)
          return (
            <button key={x.id} type="button" onClick={() => open(x)} className={`card flex w-full items-start gap-3 p-3.5 text-left ${x.read ? 'opacity-70' : 'border-brand-200 bg-brand-50/50 dark:bg-brand-900/10'}`}>
              <I className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" />
              <div className="min-w-0 flex-1"><p className="text-sm font-bold">{x.title}</p><p className="text-xs text-gray-600 dark:text-gray-400">{x.message}</p><p className="mt-1 text-[10px] text-gray-400">{fmtDateTime(x.createdAt)}</p></div>
              {!x.read && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-rose-500" />}
            </button>) })}</div>
      )}
    </div>
  )
}
