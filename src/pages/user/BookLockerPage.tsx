import React, { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, Lock } from 'lucide-react';
import { useAppStore } from '../../store/AppContext';
import { PaymentMethod } from '../../types/locker';
import {
  addDays,
  datesOverlap,
  diffDaysInclusive,
  formatCurrency,
  getTodayString,
} from '../../utils/dateUtils';

interface BookLockerPageProps {
  preselectedLockerId: string | null;
  onCancel: () => void;
  onBookedSuccess: () => void;
}

export function BookLockerPage({
  preselectedLockerId,
  onCancel,
  onBookedSuccess,
}: BookLockerPageProps) {
  const { db, currentUser, submitBooking } = useAppStore();
  const availableLockers = useMemo(
    () => db.lockers.filter((l) => l.status === 'Available'),
    [db.lockers]
  );

  const initialLockerId =
    preselectedLockerId &&
    availableLockers.some((l) => l.locker_id === preselectedLockerId)
      ? preselectedLockerId
      : availableLockers[0]?.locker_id || '';

  const today = getTodayString();
  const [lockerId, setLockerId] = useState(initialLockerId);
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(addDays(today, 6));
  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethod>('Campus Card');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const selectedLocker = db.lockers.find((l) => l.locker_id === lockerId);
  const durationDays = diffDaysInclusive(startDate, endDate);
  const totalAmount =
    selectedLocker && durationDays > 0 ? durationDays * selectedLocker.price : 0;

  const hasConflict = useMemo(() => {
    if (!lockerId || durationDays <= 0) return false;
    return db.locker_rentals.some(
      (r) =>
        r.locker_id === lockerId &&
        (r.booking_status === 'Active' || r.booking_status === 'Approved') &&
        datesOverlap(startDate, endDate, r.start_date, r.end_date)
    );
  }, [db.locker_rentals, lockerId, startDate, endDate, durationDays]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!lockerId) {
      setError('Please select an available locker.');
      return;
    }
    if (startDate < today) {
      setError('Rental start date cannot be in the past.');
      return;
    }
    if (durationDays <= 0) {
      setError('Rental end date must be on or after the start date.');
      return;
    }
    if (hasConflict) {
      setError(
        'This locker already has an approved or active reservation during your selected dates.'
      );
      return;
    }

    setError('');
    setSubmitting(true);
    setTimeout(() => {
      const res = submitBooking({
        lockerId,
        startDate,
        endDate,
        paymentMethod,
      });
      setSubmitting(false);
      if (!res.ok) {
        setError(res.message);
      } else {
        onBookedSuccess();
      }
    }, 250);
  };

  if (availableLockers.length === 0) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center max-w-xl mx-auto">
        <Lock className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
        <h2 className="font-display font-semibold text-lg text-[#0F172A] dark:text-white">
          No Available Lockers Right Now
        </h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          All bays are currently occupied, reserved, or undergoing maintenance.
        </p>
        <button
          type="button"
          onClick={onCancel}
          className="mt-5 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800"
        >
          Return to Dashboard
        </button>
      </div>
    );
  }

  return (
    <div className="grid lg:grid-cols-12 gap-6 items-start">
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8 space-y-5"
      >
        <div>
          <h2 className="font-display font-bold text-lg text-[#0F172A] dark:text-white">
            New Locker Booking Request
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Requests enter Pending status until verified and allocated by an administrator.
          </p>
        </div>

        {error && (
          <div className="p-3.5 rounded-lg bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800 text-sm text-red-700 dark:text-red-300 flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Select Locker (Available Only)
            </label>
            <select
              value={lockerId}
              onChange={(e) => setLockerId(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            >
              {availableLockers.map((l) => (
                <option key={l.locker_id} value={l.locker_id}>
                  {l.locker_number} — {l.location} ({l.size}, ₹{l.price}/day)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Locker Number
            </label>
            <input
              type="text"
              readOnly
              value={selectedLocker?.locker_number ?? ''}
              className="w-full px-3.5 py-2.5 text-sm font-mono bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200"
            />
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              User Name
            </label>
            <input
              type="text"
              readOnly
              value={currentUser?.name ?? ''}
              className="w-full px-3.5 py-2.5 text-sm bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Simulated Payment Method
            </label>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            >
              <option value="Campus Card">Campus Card</option>
              <option value="UPI / Instant">UPI / Instant</option>
              <option value="Credit Card">Credit Card</option>
              <option value="Net Banking">Net Banking</option>
            </select>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Rental Start Date
            </label>
            <input
              type="date"
              min={today}
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Rental End Date
            </label>
            <input
              type="date"
              min={startDate || today}
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
          </div>
        </div>

        <div className="grid sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Rental Duration
            </label>
            <input
              type="text"
              readOnly
              value={durationDays > 0 ? `${durationDays} days` : 'Invalid range'}
              className="w-full px-3.5 py-2.5 text-sm font-mono bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Rental Price
            </label>
            <input
              type="text"
              readOnly
              value={selectedLocker ? `${formatCurrency(selectedLocker.price)} / day` : '—'}
              className="w-full px-3.5 py-2.5 text-sm font-mono bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Total Amount
            </label>
            <input
              type="text"
              readOnly
              value={formatCurrency(totalAmount)}
              className="w-full px-3.5 py-2.5 text-sm font-mono font-bold bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 rounded-lg text-[#2563EB] dark:text-blue-300"
            />
          </div>
        </div>

        {/* Availability status indicator */}
        <div
          className={`p-3.5 rounded-lg border text-xs flex items-center gap-2.5 ${
            hasConflict
              ? 'bg-red-50 dark:bg-red-950/60 border-red-200 dark:border-red-800 text-red-700 dark:text-red-300'
              : durationDays > 0
              ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
              : 'bg-amber-50 dark:bg-amber-950/60 border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300'
          }`}
        >
          {hasConflict ? (
            <>
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>Date conflict detected with an existing reservation.</span>
            </>
          ) : durationDays > 0 ? (
            <>
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>
                Locker {selectedLocker?.locker_number} is clear for {durationDays} days (no overlapping bookings).
              </span>
            </>
          ) : (
            <>
              <Info className="w-4 h-4 shrink-0" />
              <span>Select a valid start and end date to check availability.</span>
            </>
          )}
        </div>

        <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 flex items-start gap-2.5">
          <Info className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
          <span>
            Prototype Simulation Notice: Payment authorization is simulated for workflow
            testing. No real card or bank transaction is processed.
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onCancel}
            className="px-5 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting || hasConflict || durationDays <= 0}
            className="px-6 py-2.5 text-sm font-semibold text-white bg-[#2563EB] hover:bg-blue-700 disabled:opacity-50 rounded-lg transition-colors"
          >
            {submitting ? 'Submitting Request...' : 'Confirm Booking'}
          </button>
        </div>
      </form>

      {/* Selected Locker Summary Sidebar */}
      <div className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <h3 className="font-display font-semibold text-base text-[#0F172A] dark:text-white">
          Selected Compartment Summary
        </h3>
        {selectedLocker && (
          <div className="space-y-3 text-sm">
            <div className="p-4 rounded-lg bg-[#F8FAFC] dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
              <p className="font-mono font-bold text-xl text-[#0F172A] dark:text-white">
                {selectedLocker.locker_number}
              </p>
              <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
                {selectedLocker.locker_id}
              </p>
              <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">
                {selectedLocker.description}
              </p>
            </div>
            <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-800">
              <span className="text-slate-500 dark:text-slate-400">Location</span>
              <span className="font-medium text-slate-900 dark:text-slate-100">
                {selectedLocker.location}
              </span>
            </div>
            <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-800">
              <span className="text-slate-500 dark:text-slate-400">Size</span>
              <span className="font-medium text-slate-900 dark:text-slate-100">
                {selectedLocker.size}
              </span>
            </div>
            <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-800">
              <span className="text-slate-500 dark:text-slate-400">Daily Rate</span>
              <span className="font-mono font-medium text-slate-900 dark:text-slate-100 tabular-nums">
                {formatCurrency(selectedLocker.price)}
              </span>
            </div>
            <div className="flex justify-between py-2">
              <span className="font-semibold text-slate-900 dark:text-white">
                Estimated Total
              </span>
              <span className="font-mono font-bold text-lg text-[#2563EB] dark:text-blue-400 tabular-nums">
                {formatCurrency(totalAmount)}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
