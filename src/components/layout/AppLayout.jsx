import { useEffect, useState } from 'react';
import { Outlet, NavLink, Link, useLocation } from 'react-router-dom';
import { Home, Wallet, Users, BarChart3, Settings, Bell } from 'lucide-react';
import BottomNav from '../navigation/BottomNav';
import Avatar from '../ui/Avatar';
import { useAuth } from '../../contexts/AuthContext';
import { countUnreadNotifications } from '../../services/notifications/notificationService';

const desktopLinks = [
  { to: '/', label: 'ড্যাশবোর্ড (হোম)', icon: Home },
  { to: '/personal', label: 'আমার হিসাব', icon: Wallet },
  { to: '/groups', label: 'গ্রুপ হিসাব', icon: Users },
  { to: '/reports', label: 'স্মার্ট রিপোর্ট', icon: BarChart3 },
  { to: '/notifications', label: 'নোটিফিকেশন', icon: Bell },
  { to: '/settings', label: 'সেটিংস', icon: Settings },
];

export default function AppLayout() {
  const { user, userProfile } = useAuth();
  const location = useLocation();
  const [unread, setUnread] = useState(0);

  // পেজ বদলালে অপঠিত নোটিফিকেশন সংখ্যা রিফ্রেশ
  useEffect(() => {
    if (!user) return;
    countUnreadNotifications(user.uid).then(setUnread).catch(() => {});
  }, [user, location.pathname]);

  const Badge = () =>
    unread > 0 ? (
      <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center">
        {unread > 9 ? '৯+' : unread.toLocaleString('bn-BD')}
      </span>
    ) : null;

  return (
    <div className="min-h-screen flex">
      {/* ডেস্কটপ Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 print:hidden bg-white dark:bg-gray-900 border-r border-gray-100 dark:border-gray-800">
        <div className="px-6 py-5 border-b border-gray-100 dark:border-gray-800">
          <h1 className="text-xl font-bold text-brand-600">হিসাব খাতা</h1>
          <p className="text-xs text-gray-500 dark:text-gray-400">প্রতিটি টাকার হিসাব থাকুক আপনার হাতেই</p>
        </div>
        <nav className="flex-1 px-3 py-4 space-y-1">
          {desktopLinks.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                  isActive
                    ? 'bg-brand-50 text-brand-700 dark:bg-brand-900/30 dark:text-brand-400'
                    : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
                }`
              }
            >
              <span className="relative">
                <Icon className="w-5 h-5" />
                {to === '/notifications' && <Badge />}
              </span>
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <Link
          to="/settings"
          className="p-4 border-t border-gray-100 dark:border-gray-800 flex items-center gap-3 hover:bg-gray-50 dark:hover:bg-gray-800/50"
        >
          <Avatar src={userProfile?.photoURL} name={userProfile?.fullName} size="sm" />
          <div className="min-w-0">
            <p className="text-sm font-semibold truncate">{userProfile?.fullName}</p>
            <p className="text-xs text-gray-500 truncate">{userProfile?.email}</p>
          </div>
        </Link>
      </aside>

      <div className="flex-1 md:pl-64 print:pl-0 flex flex-col min-w-0">
        {/* মোবাইল টপ হেডার */}
        <header className="md:hidden print:hidden sticky top-0 z-30 bg-white/90 dark:bg-gray-900/90 backdrop-blur border-b border-gray-100 dark:border-gray-800 px-4 py-3 flex items-center justify-between">
          <h1 className="text-lg font-bold text-brand-600 leading-tight">হিসাব খাতা</h1>
          <div className="flex items-center gap-2.5">
            <Link
              to="/notifications"
              className="relative p-2 rounded-full text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
              aria-label="নোটিফিকেশন"
            >
              <Bell className="w-5 h-5" />
              <Badge />
            </Link>
            <Link to="/settings">
              <Avatar src={userProfile?.photoURL} name={userProfile?.fullName} size="sm" />
            </Link>
          </div>
        </header>

        <main className="flex-1 max-w-5xl w-full mx-auto px-4 pt-4 pb-24 md:pb-8 print:pb-0">
          <Outlet />
        </main>
      </div>

      <BottomNav />
    </div>
  );
}
