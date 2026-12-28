import { RotateCcw } from 'lucide-react';
import { ThemeToggle } from '../../components/ui/ThemeToggle';
import { useAppStore } from '../../store/AppContext';
import { formatDisplayDate } from '../../utils/dateUtils';

export function AdminSettingsPage() {
  const {
    db,
    currentUser,
    dbHealth,
    resetDatabase,
    markAllNotificationsRead,
    markNotificationRead,
  } = useAppStore();

  const adminNotifications = db.notifications.filter(
    (n) => n.recipient_id === 'ADMIN'
  );

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Administrator Account Info */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display font-semibold text-base text-[#0F172A] dark:text-white">
              Administrator Account &amp; System Configuration
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Signed in as {currentUser?.name} ({currentUser?.email})
            </p>
          </div>
          <ThemeToggle showLabel />
        </div>

        <div className="grid sm:grid-cols-3 gap-4 pt-2 text-sm">
          <div className="p-4 rounded-lg bg-[#F8FAFC] dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Lockers in Registry
            </p>
            <p className="mt-1 font-mono font-bold text-lg text-[#0F172A] dark:text-white tabular-nums">
              {db.lockers.length}
            </p>
          </div>
          <div className="p-4 rounded-lg bg-[#F8FAFC] dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Registered Users
            </p>
            <p className="mt-1 font-mono font-bold text-lg text-[#0F172A] dark:text-white tabular-nums">
              {db.users.filter((u) => u.role === 'user').length}
            </p>
          </div>
          <div className="p-4 rounded-lg bg-[#F8FAFC] dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Rental Ledger Rows
            </p>
            <p className="mt-1 font-mono font-bold text-lg text-[#0F172A] dark:text-white tabular-nums">
              {db.locker_rentals.length}
            </p>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Synchronize Cloud SQL Database
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {dbHealth?.connected && dbHealth?.allTablesAccessible
                ? `Connected to ${dbHealth.database ?? 'smartlocker'} via ${dbHealth.connectionMethod ?? 'Cloud SQL'} (SELECT 1 verified, all 6 tables accessible).`
                : dbHealth?.message ||
                  'Checks GET /api/health/db and reloads live records from Google Cloud SQL (MySQL).'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void resetDatabase()}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#2563EB] dark:text-blue-400 border border-blue-200 dark:border-blue-800 hover:bg-blue-50 dark:hover:bg-blue-950/50 rounded-lg shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Sync from Cloud SQL</span>
          </button>
        </div>
      </div>

      {/* Admin Notification Feed */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h3 className="font-display font-semibold text-base text-[#0F172A] dark:text-white">
            System Notifications Log
          </h3>
          <button
            type="button"
            onClick={markAllNotificationsRead}
            className="text-xs font-semibold text-[#2563EB] dark:text-blue-400 hover:underline"
          >
            Mark All Read
          </button>
        </div>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {adminNotifications.map((n) => (
            <div
              key={n.notification_id}
              onClick={() => markNotificationRead(n.notification_id)}
              className={`px-6 py-4 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50 flex items-start justify-between gap-4 ${
                !n.read ? 'bg-blue-50/40 dark:bg-blue-950/30' : ''
              }`}
            >
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {n.title}
                </p>
                <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-300">
                  {n.message}
                </p>
              </div>
              <span className="text-xs text-slate-400 dark:text-slate-500 tabular-nums shrink-0">
                {formatDisplayDate(n.created_at)}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
