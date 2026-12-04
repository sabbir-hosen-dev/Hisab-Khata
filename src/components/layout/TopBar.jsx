import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Bell, LogOut, Settings, User } from 'lucide-react'
import Avatar from '../ui/Avatar'
import { useAuth } from '../../contexts/AuthContext'
import { useNotifications } from '../../hooks/useNotifications'

export default function TopBar() {
  const { user, profile, logout } = useAuth()
  const { unread } = useNotifications(user?.uid, profile?.notificationPrefs)
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const nav = useNavigate()
  useEffect(() => {
    const close = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', close); document.addEventListener('touchstart', close)
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('touchstart', close) }
  }, [])
  return (
    <header className="no-print sticky top-0 z-30 border-b border-gray-100 bg-white/90 backdrop-blur dark:border-gray-800 dark:bg-gray-900/90" style={{ paddingTop: 'var(--safe-t)' }}>
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
        <Link to="/" className="text-lg font-bold text-brand-600 md:invisible">হিসাব খাতা</Link>
        <div className="flex items-center gap-2">
          <Link to="/notifications" className="relative rounded-full p-2 text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800" aria-label="নোটিফিকেশন">
            <Bell className="h-5 w-5" />
            {unread > 0 && <span className="absolute -right-0.5 -top-0.5 min-w-[18px] rounded-full bg-rose-600 px-1 text-center text-[10px] font-bold leading-[18px] text-white">{unread > 9 ? '৯+' : unread}</span>}
          </Link>
          <div className="relative" ref={ref}>
            <button type="button" onClick={() => setOpen((o) => !o)} aria-label="প্রোফাইল মেনু" aria-expanded={open}><Avatar src={profile?.photoURL} name={profile?.fullName} size="sm" /></button>
            {open && (
              <div className="sheet-in absolute right-0 mt-2 w-56 overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-xl dark:border-gray-800 dark:bg-gray-900">
                <div className="border-b border-gray-100 px-4 py-3 dark:border-gray-800">
                  <p className="truncate text-sm font-semibold">{profile?.fullName}</p>
                  <p className="truncate text-xs text-gray-500">{profile?.email}</p>
                </div>
                <button type="button" className="flex w-full items-center gap-2.5 px-4 py-2.5 text-sm hover:bg-gray-50 dark:hover:bg-gray-800" onClick={() => { setOpen(false); nav('/settings') }}><User className="h-4 w-4" />প্রোফাইল</button>
                <button type="button" className="flex w-full items-center gap-2.5 px-4 py-2.5 text-sm hover:bg-gray-50 dark:hover:bg-gray-800" onClick={() => { setOpen(false); nav('/settings') }}><Settings className="h-4 w-4" />সেটিংস</button>
                <button type="button" className="flex w-full items-center gap-2.5 px-4 py-2.5 text-sm text-rose-600 hover:bg-gray-50 dark:hover:bg-gray-800" onClick={() => { setOpen(false); logout() }}><LogOut className="h-4 w-4" />লগআউট</button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}
