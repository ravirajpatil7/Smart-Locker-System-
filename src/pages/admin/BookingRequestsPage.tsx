import { useState } from 'react';
import { Check, Eye, X } from 'lucide-react';
import { Modal } from '../../components/ui/Modal';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useAppStore } from '../../store/AppContext';
import { LockerRental } from '../../types/locker';
import {
  datesOverlap,
  formatCurrency,
  formatDisplayDate,
} from '../../utils/dateUtils';

export function BookingRequestsPage() {
  const { db, approveBooking, rejectBooking, pushToast } = useAppStore();
  const [inspectTarget, setInspectTarget] = useState<LockerRental | null>(null);
  const [rejectTarget, setRejectTarget] = useState<LockerRental | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [rejectError, setRejectError] = useState('');

  const pending = db.locker_rentals.filter(
    (r) => r.booking_status === 'Pending'
  );

  const handleApprove = (rentalId: string) => {
    const res = approveBooking(rentalId);
    if (!res.ok) {
      pushToast('error', res.message);
    }
  };

  const handleConfirmReject = () => {
    if (!rejectTarget) return;
    if (!rejectionReason.trim()) {
      setRejectError('Please specify a reason for rejecting this request.');
      return;
    }
    const res = rejectBooking(rejectTarget.rental_id, rejectionReason);
    if (res.ok) {
      setRejectTarget(null);
      setRejectionReason('');
      setRejectError('');
    } else {
      setRejectError(res.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex items-center justify-between">
        <div>
          <h2 className="font-display font-semibold text-base text-[#0F172A] dark:text-white">
            Pending Booking Requests ({pending.length})
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Verify date availability, approve to allocate lockers, or reject with reason.
          </p>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        {pending.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500 dark:text-slate-400">
            No pending booking requests remain in the queue.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/60 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-3.5 px-4">Booking ID</th>
                  <th className="py-3.5 px-4">Applicant</th>
                  <th className="py-3.5 px-4">Locker</th>
                  <th className="py-3.5 px-4">Rental Dates</th>
                  <th className="py-3.5 px-4 text-right">Amount</th>
                  <th className="py-3.5 px-4">Conflict Check</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {pending.map((r) => {
                  const user = db.users.find((u) => u.user_id === r.user_id);
                  const locker = db.lockers.find(
                    (l) => l.locker_id === r.locker_id
                  );
                  const conflict = db.locker_rentals.some(
                    (other) =>
                      other.locker_id === r.locker_id &&
                      other.rental_id !== r.rental_id &&
                      (other.booking_status === 'Active' ||
                        other.booking_status === 'Approved') &&
                      datesOverlap(
                        r.start_date,
                        r.end_date,
                        other.start_date,
                        other.end_date
                      )
                  );
                  const unavailableLocker =
                    locker?.status === 'Maintenance' ||
                    locker?.status === 'Occupied';

                  return (
                    <tr
                      key={r.rental_id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50"
                    >
                      <td className="py-3.5 px-4 font-mono text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {r.rental_id}
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-medium text-slate-900 dark:text-slate-100">
                          {user?.name}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {user?.email}
                        </p>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                          {locker?.locker_number}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {locker?.location}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                        {formatDisplayDate(r.start_date)} –{' '}
                        {formatDisplayDate(r.end_date)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-xs font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                        {formatCurrency(r.amount)}
                      </td>
                      <td className="py-3.5 px-4">
                        {conflict || unavailableLocker ? (
                          <StatusBadge status="Failed" />
                        ) : (
                          <StatusBadge status="Available" />
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setInspectTarget(r)}
                            className="p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md"
                            title="Inspect Details"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleApprove(r.rental_id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-md"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Approve</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setRejectTarget(r);
                              setRejectionReason('');
                              setRejectError('');
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800 hover:bg-red-50 dark:hover:bg-red-950/50 rounded-md"
                          >
                            <X className="w-3.5 h-3.5" />
                            <span>Reject</span>
                          </button>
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

      {/* Inspect Modal */}
      <Modal
        open={Boolean(inspectTarget)}
        onClose={() => setInspectTarget(null)}
        title={`Inspect Request — ${inspectTarget?.rental_id ?? ''}`}
      >
        {inspectTarget && (() => {
          const user = db.users.find((u) => u.user_id === inspectTarget.user_id);
          const locker = db.lockers.find(
            (l) => l.locker_id === inspectTarget.locker_id
          );
          return (
            <div className="space-y-3 text-sm">
              <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500 dark:text-slate-400">User</span>
                <span className="font-medium">
                  {user?.name} ({user?.phone})
                </span>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500 dark:text-slate-400">
                  Selected Locker
                </span>
                <span className="font-mono font-semibold">
                  {locker?.locker_number} · {locker?.location} ({locker?.size})
                </span>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500 dark:text-slate-400">
                  Requested Window
                </span>
                <span className="tabular-nums">
                  {formatDisplayDate(inspectTarget.start_date)} –{' '}
                  {formatDisplayDate(inspectTarget.end_date)}
                </span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-slate-500 dark:text-slate-400">
                  Total Rental Charge
                </span>
                <span className="font-mono font-bold text-[#2563EB] dark:text-blue-400">
                  {formatCurrency(inspectTarget.amount)}
                </span>
              </div>
            </div>
          );
        })()}
      </Modal>

      {/* Reject Reason Modal */}
      <Modal
        open={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        title={`Reject Booking — ${rejectTarget?.rental_id ?? ''}`}
        subtitle="Provide a clear reason. The user will be notified immediately."
      >
        <div className="space-y-4">
          {rejectError && (
            <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800 text-sm text-red-700 dark:text-red-300">
              {rejectError}
            </div>
          )}
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Rejection Reason
            </label>
            <textarea
              rows={3}
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="e.g. Scheduled electrical inspection in this locker bank."
              className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
            />
          </div>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setRejectTarget(null)}
              className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmReject}
              className="px-4 py-2 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg"
            >
              Confirm Rejection
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
