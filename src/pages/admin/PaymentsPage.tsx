import { useMemo, useState } from 'react';
import { Info, Search } from 'lucide-react';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useAppStore } from '../../store/AppContext';
import { PaymentStatus } from '../../types/locker';
import { formatCurrency, formatDisplayDate } from '../../utils/dateUtils';

export function PaymentsPage() {
  const { db, updatePaymentStatus } = useAppStore();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | PaymentStatus>('All');

  const paidTotal = db.payments
    .filter((p) => p.payment_status === 'Paid')
    .reduce((acc, p) => acc + p.amount, 0);
  const pendingTotal = db.payments
    .filter((p) => p.payment_status === 'Pending')
    .reduce((acc, p) => acc + p.amount, 0);
  const failedCount = db.payments.filter(
    (p) => p.payment_status === 'Failed'
  ).length;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.payments
      .filter((p) =>
        statusFilter === 'All' ? true : p.payment_status === statusFilter
      )
      .filter((p) => {
        if (!q) return true;
        const user = db.users.find((u) => u.user_id === p.user_id);
        return (
          p.payment_id.toLowerCase().includes(q) ||
          p.rental_id.toLowerCase().includes(q) ||
          (user?.name.toLowerCase().includes(q) ?? false)
        );
      });
  }, [db.payments, db.users, search, statusFilter]);

  return (
    <div className="space-y-6">
      <div className="p-4 rounded-xl bg-blue-50/70 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800/80 text-xs sm:text-sm text-slate-700 dark:text-slate-200 flex items-start gap-3">
        <Info className="w-4 h-4 text-[#2563EB] dark:text-blue-400 shrink-0 mt-0.5" />
        <span>
          Simulated Prototype Payment Ledger: All payment records and status updates
          below represent simulated academic prototype transactions rather than live
          financial settlements.
        </span>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Simulated Paid Revenue
          </p>
          <p className="mt-2 text-2xl sm:text-3xl font-display font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
            {formatCurrency(paidTotal)}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Pending Authorizations
          </p>
          <p className="mt-2 text-2xl sm:text-3xl font-display font-bold text-amber-600 dark:text-amber-400 tabular-nums">
            {formatCurrency(pendingTotal)}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Failed / Voided Records
          </p>
          <p className="mt-2 text-2xl sm:text-3xl font-display font-bold text-red-600 dark:text-red-400 tabular-nums">
            {failedCount}
          </p>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search payment ID, booking ID, or user..."
            className="w-full pl-10 pr-3.5 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
          {(['All', 'Paid', 'Pending', 'Failed'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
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

      {/* Transaction History Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/60 text-xs font-medium text-slate-500 dark:text-slate-400">
                <th className="py-3.5 px-4">Payment ID</th>
                <th className="py-3.5 px-4">User Name</th>
                <th className="py-3.5 px-4">Booking ID</th>
                <th className="py-3.5 px-4 text-right">Amount</th>
                <th className="py-3.5 px-4">Payment Date</th>
                <th className="py-3.5 px-4">Payment Method</th>
                <th className="py-3.5 px-4">Payment Status</th>
                <th className="py-3.5 px-4 text-right">Simulate Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              {filtered.map((p) => {
                const user = db.users.find((u) => u.user_id === p.user_id);
                return (
                  <tr
                    key={p.payment_id}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50"
                  >
                    <td className="py-3.5 px-4 font-mono text-xs font-semibold text-slate-900 dark:text-slate-100">
                      {p.payment_id}
                    </td>
                    <td className="py-3.5 px-4 text-slate-900 dark:text-slate-100">
                      {user?.name}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-slate-600 dark:text-slate-300">
                      {p.rental_id}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-xs font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                      {formatCurrency(p.amount)}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                      {formatDisplayDate(p.payment_date)}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-700 dark:text-slate-300">
                      {p.payment_method}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={p.payment_status} />
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <select
                        value={p.payment_status}
                        aria-label={`Update status for ${p.payment_id}`}
                        onChange={(e) =>
                          updatePaymentStatus(
                            p.payment_id,
                            e.target.value as PaymentStatus
                          )
                        }
                        className="px-2.5 py-1 text-xs border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                      >
                        <option value="Paid">Paid</option>
                        <option value="Pending">Pending</option>
                        <option value="Failed">Failed</option>
                      </select>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
