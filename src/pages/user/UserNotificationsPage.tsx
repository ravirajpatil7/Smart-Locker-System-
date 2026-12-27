import { Bell, CheckCheck } from 'lucide-react';
import { useAppStore } from '../../store/AppContext';
import { formatDisplayDate } from '../../utils/dateUtils';

export function UserNotificationsPage() {
  const { db, currentUser, markNotificationRead, markAllNotificationsRead } =
    useAppStore();
  if (!currentUser) return null;

  const list = db.notifications.filter(
    (n) => n.recipient_id === currentUser.user_id
  );
  const unread = list.filter((n) => !n.read).length;

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
      <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-semibold text-base text-[#0F172A] dark:text-white">
            Notification History
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {unread} unread alerts across booking updates, allocations, and renewals.
          </p>
        </div>
        {unread > 0 && (
          <button
            type="button"
            onClick={markAllNotificationsRead}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#2563EB] dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 rounded-lg"
          >
            <CheckCheck className="w-4 h-4" />
            <span>Mark All Read</span>
          </button>
        )}
      </div>

      {list.length === 0 ? (
        <div className="p-12 text-center">
          <Bell className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
          <p className="text-sm text-slate-500 dark:text-slate-400">
            No notifications yet.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {list.map((n) => (
            <div
              key={n.notification_id}
              onClick={() => markNotificationRead(n.notification_id)}
              className={`px-6 py-4 cursor-pointer transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50 flex items-start justify-between gap-4 ${
                !n.read ? 'bg-blue-50/40 dark:bg-blue-950/30' : ''
              }`}
            >
              <div>
                <div className="flex items-center gap-2.5">
                  <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {n.title}
                  </span>
                  {!n.read && (
                    <span className="text-[11px] font-medium text-[#2563EB] dark:text-blue-400">
                      Unread
                    </span>
                  )}
                </div>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                  {n.message}
                </p>
              </div>
              <span className="text-xs text-slate-400 dark:text-slate-500 tabular-nums shrink-0">
                {formatDisplayDate(n.created_at)}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
