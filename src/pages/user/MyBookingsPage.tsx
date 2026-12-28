import { useMemo, useState } from 'react';
import { Modal } from '../../components/ui/Modal';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useAppStore } from '../../store/AppContext';
import { BookingStatus, LockerRental, PaymentMethod } from '../../types/locker';
import { formatCurrency, formatDisplayDate } from '../../utils/dateUtils';

const FILTER_TABS: ('All' | BookingStatus)[] = [
  'All',
  'Pending',
  'Approved',
  'Active',
  'Rejected',
  'Completed',
  'Cancelled',
];

export function MyBookingsPage() {
  const { db, currentUser, cancelBooking, renewBooking } = useAppStore();
  const [filter, setFilter] = useState<'All' | BookingStatus>('All');
  const [detailRental, setDetailRental] = useState<LockerRental | null>(null);
  const [renewTarget, setRenewTarget] = useState<LockerRental | null>(null);
  const [extraDays, setExtraDays] = useState(7);
  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethod>('Campus Card');

  const myRentals = useMemo(() => {
    if (!currentUser) return [];
    return db.locker_rentals
      .filter((r) => r.user_id === currentUser.user_id)
      .filter((r) => (filter === 'All' ? true : r.booking_status === filter));
  }, [db.locker_rentals, currentUser, filter]);

  const renewLocker = renewTarget
    ? db.lockers.find((l) => l.locker_id === renewTarget.locker_id)
    : null;

  const handleConfirmRenew = async () => {
    if (!renewTarget) return;
    const res = await renewBooking(renewTarget.rental_id, extraDays, paymentMethod);
    if (res.ok) {
      setRenewTarget(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
          {FILTER_TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                filter === tab
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
        <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
          {myRentals.length} booking records
        </span>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        {myRentals.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500 dark:text-slate-400">
            No bookings found for the selected status filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/60 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-3.5 px-4">Booking ID</th>
                  <th className="py-3.5 px-4">Locker Number</th>
                  <th className="py-3.5 px-4">Booking Date</th>
                  <th className="py-3.5 px-4">Start Date</th>
                  <th className="py-3.5 px-4">End Date</th>
                  <th className="py-3.5 px-4 text-right">Rental Amount</th>
                  <th className="py-3.5 px-4">Booking Status</th>
                  <th className="py-3.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {myRentals.map((r) => {
                  const locker = db.lockers.find(
                    (l) => l.locker_id === r.locker_id
                  );
                  const canCancel =
                    r.booking_status === 'Pending' ||
                    r.booking_status === 'Approved';
                  const canRenew =
                    r.booking_status === 'Active' ||
                    r.booking_status === 'Approved';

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
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                        {formatDisplayDate(r.booking_date)}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                        {formatDisplayDate(r.start_date)}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                        {formatDisplayDate(r.end_date)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-xs font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                        {formatCurrency(r.amount)}
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusBadge status={r.booking_status} />
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setDetailRental(r)}
                            className="px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800"
                          >
                            View Details
                          </button>
                          {canRenew && (
                            <button
                              type="button"
                              onClick={() => {
                                setRenewTarget(r);
                                setExtraDays(7);
                              }}
                              className="px-2.5 py-1 text-xs font-medium text-[#2563EB] dark:text-blue-400 border border-blue-200 dark:border-blue-800 bg-blue-50/60 dark:bg-blue-950/60 rounded-md hover:bg-blue-100 dark:hover:bg-blue-900/60"
                            >
                              Renew
                            </button>
                          )}
                          {canCancel && (
                            <button
                              type="button"
                              onClick={() => cancelBooking(r.rental_id)}
                              className="px-2.5 py-1 text-xs font-medium text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800 rounded-md hover:bg-red-50 dark:hover:bg-red-950/50"
                            >
                              Cancel
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* View Details Modal */}
      <Modal
        open={Boolean(detailRental)}
        onClose={() => setDetailRental(null)}
        title={`Booking Details — ${detailRental?.rental_id ?? ''}`}
      >
        {detailRental && (() => {
          const locker = db.lockers.find(
            (l) => l.locker_id === detailRental.locker_id
          );
          return (
            <div className="space-y-3 text-sm">
              <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500 dark:text-slate-400">Status</span>
                <StatusBadge status={detailRental.booking_status} />
              </div>
              <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500 dark:text-slate-400">Locker</span>
                <span className="font-medium text-slate-900 dark:text-slate-100">
                  {locker?.locker_number} · {locker?.location} ({locker?.size})
                </span>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500 dark:text-slate-400">
                  Booking Date
                </span>
                <span className="tabular-nums">
                  {formatDisplayDate(detailRental.booking_date)}
                </span>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500 dark:text-slate-400">
                  Rental Period
                </span>
                <span className="tabular-nums">
                  {formatDisplayDate(detailRental.start_date)} –{' '}
                  {formatDisplayDate(detailRental.end_date)}
                </span>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500 dark:text-slate-400">
                  Amount &amp; Payment
                </span>
                <span className="font-mono font-semibold tabular-nums">
                  {formatCurrency(detailRental.amount)} ({detailRental.payment_status})
                </span>
              </div>
              {detailRental.rejection_reason && (
                <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300">
                  <p className="font-semibold">Administrator Rejection Note:</p>
                  <p className="mt-1">{detailRental.rejection_reason}</p>
                </div>
              )}
            </div>
          );
        })()}
      </Modal>

      {/* Renew Booking Modal */}
      <Modal
        open={Boolean(renewTarget)}
        onClose={() => setRenewTarget(null)}
        title={`Renew Booking — ${renewTarget?.rental_id ?? ''}`}
        subtitle="Extend your rental end date with simulated prototype payment."
      >
        {renewTarget && renewLocker && (
          <div className="space-y-4">
            <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-sm flex justify-between">
              <span>Locker {renewLocker.locker_number}</span>
              <span className="font-mono font-semibold tabular-nums">
                {formatCurrency(renewLocker.price)} / day
              </span>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Additional Days (1–90)
              </label>
              <input
                type="number"
                min={1}
                max={90}
                value={extraDays}
                onChange={(e) =>
                  setExtraDays(Math.max(1, Math.min(90, Number(e.target.value) || 1)))
                }
                className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Simulated Payment Method
              </label>
              <select
                value={paymentMethod}
                onChange={(e) =>
                  setPaymentMethod(e.target.value as PaymentMethod)
                }
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              >
                <option value="Campus Card">Campus Card</option>
                <option value="UPI / Instant">UPI / Instant</option>
                <option value="Credit Card">Credit Card</option>
                <option value="Net Banking">Net Banking</option>
              </select>
            </div>
            <div className="flex justify-between items-center pt-2 text-sm">
              <span className="text-slate-600 dark:text-slate-300">
                Extension Charge (Simulated)
              </span>
              <span className="font-mono font-bold text-lg text-[#2563EB] dark:text-blue-400 tabular-nums">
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
                onClick={handleConfirmRenew}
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
