import { Suspense, useEffect } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { BarChart3, Home, Settings, Users, Wallet, WifiOff } from 'lucide-react'
import TopBar from './TopBar'
import { useOnline } from '../../hooks/useOnline'
import { Skeleton } from '../ui/Feedback'

const NAV = [
  { to: '/', label: 'হোম', icon: Home, end: true },
  { to: '/personal', label: 'আমার হিসাব', icon: Wallet },
  { to: '/groups', label: 'গ্রুপ হিসাব', icon: Users },
  { to: '/settings', label: 'সেটিংস', icon: Settings },
]
const DESKTOP_NAV = [NAV[0], NAV[1], NAV[2], { to: '/reports', label: 'রিপোর্ট', icon: BarChart3 }, NAV[3]]

export default function AppLayout() {
  const online = useOnline()
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  return (
    <div className="min-h-screen">
      <aside className="no-print fixed inset-y-0 left-0 hidden w-64 flex-col border-r border-gray-100 bg-white dark:border-gray-800 dark:bg-gray-900 md:flex">
        <div className="border-b border-gray-100 px-6 py-5 dark:border-gray-800">
          <h1 className="text-xl font-bold text-brand-600">হিসাব খাতা</h1>
          <p className="text-xs text-gray-500">প্রতিটি টাকার হিসাব থাকুক আপনার হাতেই।</p>
        </div>
        <nav className="flex-1 space-y-1 px-3 py-4">
          {DESKTOP_NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${isActive ? 'bg-brand-50 text-brand-700 dark:bg-brand-900/30 dark:text-brand-400' : 'text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800'}`}>
              <Icon className="h-5 w-5" />{label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <div className="md:pl-64">
        <TopBar />
        {!online && <div className="no-print flex items-center justify-center gap-2 bg-amber-100 px-3 py-2 text-xs font-medium text-amber-800"><WifiOff className="h-4 w-4" />অফলাইন: নতুন লেনদেন সংরক্ষণ করা যাবে না।</div>}
        <main className="mx-auto w-full max-w-5xl px-4 pb-28 pt-4 md:pb-10">
          <Suspense fallback={<Skeleton />}><Outlet /></Suspense>
        </main>
      </div>
      <nav className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-gray-100 bg-white/95 backdrop-blur dark:border-gray-800 dark:bg-gray-900/95 md:hidden" style={{ paddingBottom: 'var(--safe-b)' }}>
        <div className="grid h-16 grid-cols-4">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => `flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${isActive ? 'text-brand-600' : 'text-gray-500 dark:text-gray-400'}`}>
              {({ isActive }) => (<><span className={`rounded-xl px-4 py-1 ${isActive ? 'bg-brand-50 dark:bg-brand-900/30' : ''}`}><Icon className="h-5 w-5" /></span>{label}</>)}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  )
}
