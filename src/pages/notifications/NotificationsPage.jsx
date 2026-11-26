import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCheck } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { fetchNotifications, markNotificationRead, markAllNotificationsRead } from '../../services/notifications/notificationService';
import { formatDateTimeBn } from '../../utils/formatters';

export default function NotificationsPage() {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!user) return;
    try {
      setItems(await fetchNotifications(user.uid));
    } catch (e) {
      console.error(e);
      setError('নোটিফিকেশন লোড করা যায়নি।');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  const markAsRead = async (id) => {
    try {
      await markNotificationRead(id);
      setItems((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    } catch {
      /* ignore */
    }
  };

  const markAll = async () => {
    await markAllNotificationsRead(items);
    setItems((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const unread = items.filter((n) => !n.read).length;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">নোটিফিকেশন</h2>
        {unread > 0 && (
          <button onClick={markAll} className="btn-outline">
            <CheckCheck className="w-3.5 h-3.5" /> সব পড়া হয়েছে
          </button>
        )}
      </div>

      {error && <p className="text-xs text-red-500">{error}</p>}

      {loading ? (
        <div className="h-16 card animate-pulse" />
      ) : items.length === 0 ? (
        <div className="card p-10 text-center text-xs text-gray-500">
          <Bell className="w-7 h-7 mx-auto mb-2 text-gray-400" />
          কোনো নতুন নোটিফিকেশন নেই।
        </div>
      ) : (
        <div className="space-y-2">
          {items.map((n) => {
            const body = (
              <div className="min-w-0">
                <p className="text-xs font-bold">{n.title}</p>
                <p className="text-xs text-gray-600 dark:text-gray-400 mt-0.5">{n.message}</p>
                <p className="text-[10px] text-gray-400 mt-1">{formatDateTimeBn(n.createdAt)}</p>
              </div>
            );
            const cls = `p-3.5 rounded-2xl border flex items-start justify-between gap-3 cursor-pointer ${
              n.read
                ? 'bg-white dark:bg-gray-900 border-gray-100 dark:border-gray-800 opacity-75'
                : 'bg-brand-50/60 dark:bg-brand-950/40 border-brand-200 dark:border-brand-800'
            }`;
            return n.link ? (
              <Link key={n.id} to={n.link} onClick={() => !n.read && markAsRead(n.id)} className={cls}>
                {body}
                {n.read && <CheckCheck className="w-4 h-4 text-brand-600 shrink-0" />}
              </Link>
            ) : (
              <div key={n.id} onClick={() => !n.read && markAsRead(n.id)} className={cls}>
                {body}
                {n.read && <CheckCheck className="w-4 h-4 text-brand-600 shrink-0" />}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
