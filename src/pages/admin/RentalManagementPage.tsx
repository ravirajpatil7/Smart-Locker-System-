import { useMemo, useState } from 'react';
import { RefreshCw, Unlock } from 'lucide-react';
import { Modal } from '../../components/ui/Modal';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useAppStore } from '../../store/AppContext';
import { LockerRental, PaymentMethod } from '../../types/locker';
import {
  formatCurrency,
  formatDisplayDate,
  remainingDaysFromToday,
} from '../../utils/dateUtils';

export function RentalManagementPage() {
  const { db, completeRental, renewBooking } = useAppStore();
  const [tab, setTab] = useState<'active' | 'overdue' | 'completed'>('active');
  const [renewTarget, setRenewTarget] = useState<LockerRental | null>(null);
  const [extraDays, setExtraDays] = useState(7);

  const activeList = useMemo(
    () =>
      db.locker_rentals.filter(
        (r) => r.booking_status === 'Active' || r.booking_status === 'Approved'
      ),
    [db.locker_rentals]
  );

  const overdueList = useMemo(
    () => activeList.filter((r) => remainingDaysFromToday(r.end_date) < 0),
    [activeList]
  );

  const completedList = useMemo(
    () => db.locker_rentals.filter((r) => r.booking_status === 'Completed'),
    [db.locker_rentals]
  );

  const rows =
    tab === 'active'
      ? activeList
      : tab === 'overdue'
      ? overdueList
      : completedList;

  const renewLocker = renewTarget
    ? db.lockers.find((l) => l.locker_id === renewTarget.locker_id)
    : null;

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
          <button
            type="button"
            onClick={() => setTab('active')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors ${
              tab === 'active'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Active Rentals ({activeList.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('overdue')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors ${
              tab === 'overdue'
                ? 'bg-white dark:bg-slate-900 text-red-700 dark:text-red-400 shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Expired / Overdue ({overdueList.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('completed')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors ${
              tab === 'completed'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Completed ({completedList.length})
          </button>
        </div>

        <p className="text-xs text-slate-500 dark:text-slate-400">
          Completing a rental automatically releases the locker if no maintenance or next reservation exists.
        </p>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        {rows.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500 dark:text-slate-400">
            No rental records in this category.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/60 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-3.5 px-4">Rental ID</th>
                  <th className="py-3.5 px-4">Locker</th>
                  <th className="py-3.5 px-4">Occupant</th>
                  <th className="py-3.5 px-4">Start Date</th>
                  <th className="py-3.5 px-4">End Date</th>
                  <th className="py-3.5 px-4">Timeline</th>
                  <th className="py-3.5 px-4 text-right">Charges</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {rows.map((r) => {
                  const user = db.users.find((u) => u.user_id === r.user_id);
                  const locker = db.lockers.find(
                    (l) => l.locker_id === r.locker_id
                  );
                  const rem = remainingDaysFromToday(r.end_date);
                  const isOverdue = r.booking_status === 'Active' && rem < 0;

                  return (
                    <tr
                      key={r.rental_id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50"
                    >
                      <td className="py-3 px-4 font-mono text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {r.rental_id}
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                          {locker?.locker_number}
                        </span>
                        <span className="block text-xs text-slate-500 dark:text-slate-400">
                          {locker?.location}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-800 dark:text-slate-200">
                        {user?.name}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                        {formatDisplayDate(r.start_date)}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                        {formatDisplayDate(r.end_date)}
                      </td>
                      <td className="py-3 px-4 text-xs tabular-nums">
                        {r.booking_status === 'Completed' ? (
                          <span className="text-slate-500 dark:text-slate-400">
                            Closed {formatDisplayDate(r.completion_date)}
                          </span>
                        ) : isOverdue ? (
                          <span className="font-semibold text-red-600 dark:text-red-400">
                            Overdue {Math.abs(rem)}d
                          </span>
                        ) : (
                          <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                            {rem}d left
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                        {formatCurrency(r.amount)}
                      </td>
                      <td className="py-3 px-4">
                        <StatusBadge
                          status={isOverdue ? 'Overdue' : r.booking_status}
                        />
                      </td>
                      <td className="py-3 px-4 text-right">
                        {r.booking_status !== 'Completed' && (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setRenewTarget(r);
                                setExtraDays(7);
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[#2563EB] dark:text-blue-400 border border-blue-200 dark:border-blue-800 rounded-md hover:bg-blue-50 dark:hover:bg-blue-950/50"
                            >
                              <RefreshCw className="w-3 h-3" />
                              <span>Renew</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => completeRental(r.rental_id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-white bg-[#0F172A] dark:bg-slate-700 hover:bg-slate-800 dark:hover:bg-slate-600 rounded-md"
                            >
                              <Unlock className="w-3 h-3" />
                              <span>Release</span>
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Renew Rental Modal */}
      <Modal
        open={Boolean(renewTarget)}
        onClose={() => setRenewTarget(null)}
        title={`Renew Rental — ${renewTarget?.rental_id ?? ''}`}
      >
        {renewTarget && renewLocker && (
          <div className="space-y-4">
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Extending locker{' '}
              <span className="font-mono font-semibold text-slate-900 dark:text-white">
                {renewLocker.locker_number}
              </span>{' '}
              ({formatCurrency(renewLocker.price)}/day).
            </p>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Days to Extend
              </label>
              <input
                type="number"
                min={1}
                max={90}
                value={extraDays}
                onChange={(e) =>
                  setExtraDays(Math.max(1, Math.min(90, Number(e.target.value) || 1)))
                }
                className="w-full px-3.5 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
              />
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-slate-600 dark:text-slate-300">
                Added Rental Charge
              </span>
              <span className="font-mono font-bold text-[#2563EB] dark:text-blue-400">
                {formatCurrency(extraDays * renewLocker.price)}
              </span>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setRenewTarget(null)}
                className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  const res = await renewBooking(
                    renewTarget.rental_id,
                    extraDays,
                    'Campus Card' as PaymentMethod
                  );
                  if (res.ok) setRenewTarget(null);
                }}
                className="px-4 py-2 text-sm font-semibold text-white bg-[#2563EB] hover:bg-blue-700 rounded-lg"
              >
                Confirm Renewal
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
