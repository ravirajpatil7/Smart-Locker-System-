import { useState } from 'react';
import { Calendar, Clock, Lock, MapPin, RefreshCw } from 'lucide-react';
import { Modal } from '../../components/ui/Modal';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useAppStore } from '../../store/AppContext';
import { LockerRental, PaymentMethod } from '../../types/locker';
import {
  formatCurrency,
  formatDisplayDate,
  remainingDaysFromToday,
} from '../../utils/dateUtils';

interface MyActiveLockerPageProps {
  onBrowseLockers: () => void;
}

export function MyActiveLockerPage({
  onBrowseLockers,
}: MyActiveLockerPageProps) {
  const { db, currentUser, renewBooking, requestLockerRelease } = useAppStore();
  const [detailTarget, setDetailTarget] = useState<LockerRental | null>(null);
  const [renewTarget, setRenewTarget] = useState<LockerRental | null>(null);
  const [releaseTarget, setReleaseTarget] = useState<LockerRental | null>(null);
  const [extraDays, setExtraDays] = useState(7);
  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethod>('Campus Card');

  if (!currentUser) return null;

  const activeRentals = db.locker_rentals.filter(
    (r) =>
      r.user_id === currentUser.user_id &&
      (r.booking_status === 'Active' || r.booking_status === 'Approved')
  );

  const renewLocker = renewTarget
    ? db.lockers.find((l) => l.locker_id === renewTarget.locker_id)
    : null;

  if (activeRentals.length === 0) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-12 text-center max-w-xl mx-auto">
        <Lock className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
        <h2 className="font-display font-semibold text-lg text-[#0F172A] dark:text-white">
          No Active Allocated Lockers
        </h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Once an administrator approves your booking request, your allocated locker
          credentials and expiry countdown appear here.
        </p>
        <button
          type="button"
          onClick={onBrowseLockers}
          className="mt-5 px-5 py-2.5 text-sm font-semibold text-white bg-[#2563EB] hover:bg-blue-700 rounded-lg"
        >
          Browse Available Lockers
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {activeRentals.map((rental) => {
        const locker = db.lockers.find((l) => l.locker_id === rental.locker_id);
        const daysLeft = remainingDaysFromToday(rental.end_date);
        const isOverdue = daysLeft < 0;

        return (
          <div
            key={rental.rental_id}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-xl bg-[#2563EB] text-white flex items-center justify-center font-mono font-bold text-xl shrink-0">
                  {locker?.locker_number ?? '—'}
                </div>
                <div>
                  <div className="flex items-center gap-3">
                    <h2 className="font-display font-bold text-xl text-[#0F172A] dark:text-white">
                      Locker {locker?.locker_number}
                    </h2>
                    <StatusBadge
                      status={isOverdue ? 'Overdue' : rental.booking_status}
                    />
                  </div>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-slate-400" />
                    <span>{locker?.location}</span>
                    <span className="text-slate-300 dark:text-slate-600 mx-1">
                      ·
                    </span>
                    <span>{locker?.size} Compartment</span>
                  </p>
                </div>
              </div>

              <div className="text-left sm:text-right">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Booking Reference
                </p>
                <p className="font-mono font-semibold text-base text-[#0F172A] dark:text-white">
                  {rental.rental_id}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 py-6 border-b border-slate-200 dark:border-slate-800">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Rental Start Date</span>
                </p>
                <p className="mt-1.5 font-semibold text-sm text-slate-900 dark:text-slate-100 tabular-nums">
                  {formatDisplayDate(rental.start_date)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Rental Expiry Date</span>
                </p>
                <p className="mt-1.5 font-semibold text-sm text-slate-900 dark:text-slate-100 tabular-nums">
                  {formatDisplayDate(rental.end_date)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" />
                  <span>Remaining Rental Days</span>
                </p>
                <p
                  className={`mt-1.5 font-bold text-sm tabular-nums ${
                    isOverdue
                      ? 'text-red-600 dark:text-red-400'
                      : daysLeft <= 3
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-emerald-600 dark:text-emerald-400'
                  }`}
                >
                  {isOverdue
                    ? `Expired ${Math.abs(daysLeft)} days ago`
                    : `${daysLeft} days remaining`}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Total Rental Amount
                </p>
                <p className="mt-1.5 font-mono font-bold text-sm text-[#0F172A] dark:text-white tabular-nums">
                  {formatCurrency(rental.amount)}
                </p>
              </div>
            </div>

            <div className="pt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setRenewTarget(rental);
                  setExtraDays(7);
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#2563EB] hover:bg-blue-700 rounded-lg transition-colors"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Renew Locker</span>
              </button>
              <button
                type="button"
                onClick={() => setDetailTarget(rental)}
                className="px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors"
              >
                View Booking Details
              </button>
              <button
                type="button"
                onClick={() => setReleaseTarget(rental)}
                className="px-4 py-2.5 text-sm font-medium text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800 hover:bg-red-50 dark:hover:bg-red-950/50 rounded-lg transition-colors"
              >
                Request Locker Release
              </button>
            </div>
          </div>
        );
      })}

      {/* View Details Modal */}
      <Modal
        open={Boolean(detailTarget)}
        onClose={() => setDetailTarget(null)}
        title={`Booking Details — ${detailTarget?.rental_id ?? ''}`}
      >
        {detailTarget && (() => {
          const locker = db.lockers.find(
            (l) => l.locker_id === detailTarget.locker_id
          );
          return (
            <div className="space-y-3 text-sm">
              <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500 dark:text-slate-400">
                  Locker Number
                </span>
                <span className="font-mono font-semibold">
                  {locker?.locker_number} ({locker?.locker_id})
                </span>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500 dark:text-slate-400">Location</span>
                <span>{locker?.location}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500 dark:text-slate-400">Period</span>
                <span className="tabular-nums">
                  {formatDisplayDate(detailTarget.start_date)} –{' '}
                  {formatDisplayDate(detailTarget.end_date)}
                </span>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500 dark:text-slate-400">
                  Payment Status
                </span>
                <StatusBadge status={detailTarget.payment_status} />
              </div>
              <div className="flex justify-between py-2">
                <span className="text-slate-500 dark:text-slate-400">
                  Total Amount
                </span>
                <span className="font-mono font-bold tabular-nums">
                  {formatCurrency(detailTarget.amount)}
                </span>
              </div>
            </div>
          );
        })()}
      </Modal>

      {/* Renew Modal */}
      <Modal
        open={Boolean(renewTarget)}
        onClose={() => setRenewTarget(null)}
        title="Renew Active Locker"
        subtitle="Extend your allocation window."
      >
        {renewTarget && renewLocker && (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Extension Days (1–90)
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
            <div className="flex justify-between text-sm pt-2">
              <span className="text-slate-600 dark:text-slate-300">
                Additional Charge (Simulated)
              </span>
              <span className="font-mono font-bold text-[#2563EB] dark:text-blue-400 tabular-nums">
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
                    paymentMethod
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

      {/* Release Confirmation Modal */}
      <Modal
        open={Boolean(releaseTarget)}
        onClose={() => setReleaseTarget(null)}
        title="Confirm Locker Release"
        subtitle="Releasing your locker marks the rental completed and returns the unit to Available."
      >
        {releaseTarget && (
          <div className="space-y-4">
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Ensure all personal belongings have been removed before releasing{' '}
              <span className="font-semibold text-slate-900 dark:text-white">
                {
                  db.lockers.find((l) => l.locker_id === releaseTarget.locker_id)
                    ?.locker_number
                }
              </span>
              .
            </p>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setReleaseTarget(null)}
                className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
              >
                Keep Locker
              </button>
              <button
                type="button"
                onClick={() => {
                  requestLockerRelease(releaseTarget.rental_id);
                  setReleaseTarget(null);
                }}
                className="px-4 py-2 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg"
              >
                Confirm Release
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
