import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useAppStore } from '../../store/AppContext';
import { BookingStatus } from '../../types/locker';
import { formatCurrency, formatDisplayDate } from '../../utils/dateUtils';

export function AllBookingsPage() {
  const { db, completeRental, cancelBooking } = useAppStore();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | BookingStatus>('All');
  const [page, setPage] = useState(1);
  const pageSize = 12;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.locker_rentals
      .filter((r) =>
        statusFilter === 'All' ? true : r.booking_status === statusFilter
      )
      .filter((r) => {
        if (!q) return true;
        const user = db.users.find((u) => u.user_id === r.user_id);
        const locker = db.lockers.find((l) => l.locker_id === r.locker_id);
        return (
          r.rental_id.toLowerCase().includes(q) ||
          (user?.name.toLowerCase().includes(q) ?? false) ||
          (locker?.locker_number.toLowerCase().includes(q) ?? false)
        );
      });
  }, [db.locker_rentals, db.users, db.lockers, search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const visible = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search booking ID, user, or locker..."
            className="w-full pl-10 pr-3.5 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
          {(
            [
              'All',
              'Pending',
              'Approved',
              'Active',
              'Completed',
              'Rejected',
              'Cancelled',
            ] as const
          ).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => {
                setStatusFilter(st);
                setPage(1);
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                statusFilter === st
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/60 text-xs font-medium text-slate-500 dark:text-slate-400">
                <th className="py-3.5 px-4">Booking ID</th>
                <th className="py-3.5 px-4">User</th>
                <th className="py-3.5 px-4">Locker</th>
                <th className="py-3.5 px-4">Start – End</th>
                <th className="py-3.5 px-4 text-right">Amount</th>
                <th className="py-3.5 px-4">Payment</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Admin Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              {visible.map((r) => {
                const user = db.users.find((u) => u.user_id === r.user_id);
                const locker = db.lockers.find(
                  (l) => l.locker_id === r.locker_id
                );
                return (
                  <tr
                    key={r.rental_id}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50"
                  >
                    <td className="py-3 px-4 font-mono text-xs font-semibold text-slate-900 dark:text-slate-100">
                      {r.rental_id}
                    </td>
                    <td className="py-3 px-4 text-slate-900 dark:text-slate-100">
                      {user?.name}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs font-semibold text-slate-900 dark:text-slate-100">
                      {locker?.locker_number}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                      {formatDisplayDate(r.start_date)} –{' '}
                      {formatDisplayDate(r.end_date)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                      {formatCurrency(r.amount)}
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge status={r.payment_status} />
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge status={r.booking_status} />
                    </td>
                    <td className="py-3 px-4 text-right">
                      {r.booking_status === 'Active' && (
                        <button
                          type="button"
                          onClick={() => completeRental(r.rental_id)}
                          className="px-2.5 py-1 text-xs font-medium text-[#2563EB] dark:text-blue-400 border border-blue-200 dark:border-blue-800 rounded-md hover:bg-blue-50 dark:hover:bg-blue-950/50"
                        >
                          Release &amp; Complete
                        </button>
                      )}
                      {(r.booking_status === 'Pending' ||
                        r.booking_status === 'Approved') && (
                        <button
                          type="button"
                          onClick={() => cancelBooking(r.rental_id)}
                          className="px-2.5 py-1 text-xs font-medium text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800 rounded-md hover:bg-red-50 dark:hover:bg-red-950/50"
                        >
                          Cancel
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              Page {safePage} of {totalPages} ({filtered.length} bookings)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1.5 text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-lg disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-3 py-1.5 text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-lg disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
