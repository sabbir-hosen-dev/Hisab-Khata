import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Bell, LogOut, Settings, User } from 'lucide-react'
import Avatar from '../ui/Avatar'
import { ConfirmModal } from '../ui/Modal'
import { useAuth } from '../../contexts/AuthContext'
import { useApp } from '../../contexts/AppContext'
import { useT } from '../../hooks/useT'
import { useQuery } from '../../lib/query'
import { api } from '../../services/api'

export default function TopBar() {
  const { logout } = useAuth()
  const { profile, settings } = useApp()
  const t = useT()
  const nav = useNavigate()
  const [open, setOpen] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const [busy, setBusy] = useState(false)
  const ref = useRef(null)
  const n = useQuery(['notif', 'count'], () => api.get('/notifications', { limit: 1 }))
  const unread = settings.notifications.enabled ? n.data?.unread || 0 : 0
  useEffect(() => {
    const close = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', close); document.addEventListener('touchstart', close); document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('touchstart', close); document.removeEventListener('keydown', onKey) }
  }, [])
  return (
    <header className="no-print sticky top-0 z-30 border-b border-gray-100 bg-white/90 backdrop-blur dark:border-gray-800 dark:bg-gray-900/90" style={{ paddingTop: 'var(--safe-t)' }}>
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
        <Link to="/" className="leading-tight md:invisible"><span className="block text-lg font-bold text-brand-600">হিসাব খাতা</span><span className="block text-[10px] text-gray-500">তোমার হিসাব, তোমার নিয়ন্ত্রণে</span></Link>
        <div className="flex items-center gap-2">
          <Link to="/notifications" className="relative rounded-full p-2 text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800" aria-label={t('notifications')}>
            <Bell className="h-5 w-5" />
            {unread > 0 && <span className="absolute -end-0.5 -top-0.5 min-w-[18px] rounded-full bg-rose-600 px-1 text-center text-[10px] font-bold leading-[18px] text-white">{unread > 9 ? '9+' : unread}</span>}
          </Link>
          <div className="relative" ref={ref}>
            <button type="button" onClick={() => setOpen((o) => !o)} aria-label="প্রোফাইল মেনু" aria-haspopup="menu" aria-expanded={open}><Avatar src={profile?.photoURL} name={profile?.fullName} size="sm" /></button>
            {open && (
              <div role="menu" className="sheet-in absolute end-0 mt-2 w-56 overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-xl dark:border-gray-800 dark:bg-gray-900">
                <div className="border-b border-gray-100 px-4 py-3 dark:border-gray-800"><p className="truncate text-sm font-semibold">{profile?.fullName}</p><p className="truncate text-xs text-gray-500">{profile?.email}</p></div>
                <button type="button" className="flex w-full items-center gap-2.5 px-4 py-2.5 text-sm hover:bg-gray-50 dark:hover:bg-gray-800" onClick={() => { setOpen(false); nav('/settings?section=profile') }}><User className="h-4 w-4" />প্রোফাইল</button>
                <button type="button" className="flex w-full items-center gap-2.5 px-4 py-2.5 text-sm hover:bg-gray-50 dark:hover:bg-gray-800" onClick={() => { setOpen(false); nav('/settings') }}><Settings className="h-4 w-4" />{t('settings')}</button>
                <button type="button" className="flex w-full items-center gap-2.5 px-4 py-2.5 text-sm text-rose-600 hover:bg-gray-50 dark:hover:bg-gray-800" onClick={() => { setOpen(false); setConfirm(true) }}><LogOut className="h-4 w-4" />{t('logout')}</button>
              </div>
            )}
          </div>
        </div>
      </div>
      {confirm && <ConfirmModal title={t('logoutQ')} message={t('logoutD')} confirmText={t('logoutConfirm')} danger busy={busy} onClose={() => setConfirm(false)} onConfirm={async () => { setBusy(true); await logout() }} />}
    </header>
  )
}
