import { NavLink } from 'react-router-dom';
import { Home, Wallet, Users, Settings } from 'lucide-react';

const navItems = [
  { to: '/', label: 'হোম', icon: Home },
  { to: '/personal', label: 'আমার হিসাব', icon: Wallet },
  { to: '/groups', label: 'গ্রুপ হিসাব', icon: Users },
  { to: '/settings', label: 'সেটিংস', icon: Settings },
];

export default function BottomNav() {
  return (
    <nav
      className="md:hidden print:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-gray-900/95 backdrop-blur border-t border-gray-100 dark:border-gray-800"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <div className="grid grid-cols-4 h-16">
        {navItems.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
                isActive ? 'text-brand-600 dark:text-brand-500' : 'text-gray-500 dark:text-gray-400'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <div className={`p-1 rounded-xl ${isActive ? 'bg-brand-50 dark:bg-brand-900/30' : ''}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <span>{label}</span>
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
