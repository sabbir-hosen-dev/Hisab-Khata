import { Suspense, useEffect } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { BarChart3, BookOpen, Home, Settings, Users, Wallet, WifiOff } from 'lucide-react'
import TopBar from './TopBar'
import { Skeleton } from '../ui/Feedback'
import ErrorBoundary from '../ui/ErrorBoundary'
import { useOnline } from '../../hooks/useOnline'
import { useT } from '../../hooks/useT'
import { useApp } from '../../contexts/AppContext'
import { api } from '../../services/api'
import { invalidate, invalidateAll } from '../../lib/query'
import { reminderLabel } from '../../constants/reminders'
import { todayStr } from '../../utils/dates'

const DESKTOP = [
  { to: '/', key: 'home', icon: Home, end: true },
  { to: '/personal', key: 'personal', icon: Wallet },
  { to: '/kitab', key: 'kitab', icon: BookOpen },
  { to: '/groups', key: 'groups', icon: Users },
  { to: '/reports', key: 'reports', icon: BarChart3 },
  { to: '/settings', key: 'settings', icon: Settings },
]
const NAV = DESKTOP
const pad = (n) => String(n).padStart(2, '0')

// Reminders fire while the app is open (no push server): one in-app notification per reminder per day.
function useReminderEngine() {
  const { settings } = useApp()
  useEffect(() => {
    if (!settings.notifications.enabled || !settings.reminders.length) return undefined
    const tick = async () => {
      const now = new Date()
      const hm = `${pad(now.getHours())}:${pad(now.getMinutes())}`
      for (const r of settings.reminders) {
        if (!r.enabled || hm < r.time) continue
        if (r.frequency === 'weekly' && now.getDay() !== (r.dayOfWeek ?? 0)) continue
        if (r.frequency === 'monthly' && now.getDate() !== (r.dayOfMonth ?? 1)) continue
        const key = `hk_rem_${r.id}_${todayStr()}`
        try { if (localStorage.getItem(key)) continue; localStorage.setItem(key, '1') } catch { continue }
        try {
          await api.post('/notifications/reminder', { reminderId: r.id, date: todayStr() })
          invalidate('notif')
          if (settings.notifications.browser && 'Notification' in window && Notification.permission === 'granted') new Notification(reminderLabel(r.type), { body: r.label || 'রিমাইন্ডার' })
        } catch { try { localStorage.removeItem(key) } catch { /* ignore */ } }
      }
    }
    tick()
    const id = setInterval(tick, 60000)
    return () => clearInterval(id)
  }, [settings.reminders, settings.notifications])
}
function useAutoSync() {
  const { settings } = useApp()
  useEffect(() => {
    const sec = Number(settings.sync.intervalSec)
    if (!settings.sync.auto || !Number.isFinite(sec) || sec <= 0) return undefined
    const ms = Math.max(5, sec) * 1000
    const id = setInterval(() => { if (document.visibilityState === 'visible' && navigator.onLine) invalidateAll() }, ms)
    return () => clearInterval(id)
  }, [settings.sync.auto, settings.sync.intervalSec])
}

export default function AppLayout() {
  const online = useOnline()
  const t = useT()
  const { pathname } = useLocation()
  useReminderEngine()
  useAutoSync()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  return (
    <div className="min-h-screen">
      <aside className="no-print fixed inset-y-0 start-0 hidden w-64 flex-col border-e border-gray-100 bg-white dark:border-gray-800 dark:bg-gray-900 md:flex">
        <div className="border-b border-gray-100 px-6 py-5 dark:border-gray-800"><h1 className="text-xl font-bold text-brand-600">হিসাব খাতা</h1><p className="text-xs text-gray-500">তোমার হিসাব, তোমার নিয়ন্ত্রণে</p></div>
        <nav className="flex-1 space-y-1 px-3 py-4">
          {DESKTOP.map(({ to, key, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${isActive ? 'bg-brand-50 text-brand-700 dark:bg-brand-900/30 dark:text-brand-100' : 'text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800'}`}><Icon className="h-5 w-5" />{t(key)}</NavLink>
          ))}
        </nav>
      </aside>
      <div className="md:ps-64">
        <TopBar />
        {!online && <div className="no-print flex items-center justify-center gap-2 bg-amber-100 px-3 py-2 text-xs font-medium text-amber-800 dark:bg-amber-900/40 dark:text-amber-200"><WifiOff className="h-4 w-4" />অফলাইন: নতুন লেনদেন সংরক্ষণ করা যাবে না।</div>}
        <main className="mx-auto w-full max-w-5xl px-4 pb-28 pt-4 md:pb-10"><ErrorBoundary resetKey={pathname}><Suspense fallback={<Skeleton />}><Outlet /></Suspense></ErrorBoundary></main>
      </div>
      <nav className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-gray-100 bg-white/95 backdrop-blur dark:border-gray-800 dark:bg-gray-900/95 md:hidden" style={{ paddingBottom: 'var(--safe-b)' }}>
        <div className="grid h-16 grid-cols-6">
          {NAV.map(({ to, key, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => `flex flex-col items-center justify-center gap-0.5 text-[10.5px] font-medium ${isActive ? 'text-brand-600' : 'text-gray-500 dark:text-gray-400'}`}>
              {({ isActive }) => (<><span className={`rounded-xl px-3.5 py-1 ${isActive ? 'bg-brand-50 dark:bg-brand-900/30' : ''}`}><Icon className="h-5 w-5" /></span><span className="max-w-full truncate px-0.5">{t(key)}</span></>)}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  )
}
