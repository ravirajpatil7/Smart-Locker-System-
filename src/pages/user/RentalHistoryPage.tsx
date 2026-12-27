import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useAppStore } from '../../store/AppContext';
import { formatCurrency, formatDisplayDate } from '../../utils/dateUtils';

export function RentalHistoryPage() {
  const { db, currentUser } = useAppStore();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<
    'All' | 'Completed' | 'Rejected' | 'Cancelled'
  >('All');
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const history = useMemo(() => {
    if (!currentUser) return [];
    const q = search.trim().toLowerCase();
    return db.locker_rentals
      .filter((r) => r.user_id === currentUser.user_id)
      .filter((r) =>
        ['Completed', 'Rejected', 'Cancelled'].includes(r.booking_status)
      )
      .filter((r) =>
        statusFilter === 'All' ? true : r.booking_status === statusFilter
      )
      .filter((r) => {
        if (!q) return true;
        const locker = db.lockers.find((l) => l.locker_id === r.locker_id);
        return (
          r.rental_id.toLowerCase().includes(q) ||
          (locker?.locker_number.toLowerCase().includes(q) ?? false) ||
          (locker?.location.toLowerCase().includes(q) ?? false)
        );
      });
  }, [db.locker_rentals, db.lockers, currentUser, search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(history.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const visible = history.slice((safePage - 1) * pageSize, safePage * pageSize);

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search locker number or booking ID..."
            className="w-full pl-10 pr-3.5 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
          {(['All', 'Completed', 'Rejected', 'Cancelled'] as const).map((st) => (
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
        {visible.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500 dark:text-slate-400">
            No previous rental records match your current search or filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/60 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-3.5 px-4">Booking ID</th>
                  <th className="py-3.5 px-4">Locker Number</th>
                  <th className="py-3.5 px-4">Rental Period</th>
                  <th className="py-3.5 px-4 text-right">Amount Paid</th>
                  <th className="py-3.5 px-4">Booking Status</th>
                  <th className="py-3.5 px-4">Completion Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {visible.map((r) => {
                  const locker = db.lockers.find(
                    (l) => l.locker_id === r.locker_id
                  );
                  return (
                    <tr
                      key={r.rental_id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50"
                    >
                      <td className="py-3.5 px-4 font-mono text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {r.rental_id}
                      </td>
                      <td className="py-3.5 px-4 font-medium text-slate-900 dark:text-slate-100">
                        {locker?.locker_number ?? r.locker_id}
                        <span className="ml-2 text-xs font-normal text-slate-500 dark:text-slate-400">
                          {locker?.location}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                        {formatDisplayDate(r.start_date)} –{' '}
                        {formatDisplayDate(r.end_date)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-xs font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                        {r.booking_status === 'Completed'
                          ? formatCurrency(r.amount)
                          : formatCurrency(0)}
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusBadge status={r.booking_status} />
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                        {formatDisplayDate(r.completion_date)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {totalPages > 1 && (
          <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              Page {safePage} of {totalPages} ({history.length} total)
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
