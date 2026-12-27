import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  Hourglass,
  Lock,
  MapPin,
} from 'lucide-react';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useAppStore } from '../../store/AppContext';
import {
  formatCurrency,
  formatDisplayDate,
  remainingDaysFromToday,
} from '../../utils/dateUtils';

interface UserDashboardHomeProps {
  onNavigate: (page: string) => void;
  onSelectLockerToBook: (lockerId: string) => void;
}

export function UserDashboardHome({
  onNavigate,
  onSelectLockerToBook,
}: UserDashboardHomeProps) {
  const { db, currentUser } = useAppStore();
  if (!currentUser) return null;

  const myRentals = db.locker_rentals.filter(
    (r) => r.user_id === currentUser.user_id
  );
  const activeRentals = myRentals.filter((r) => r.booking_status === 'Active');
  const pendingRentals = myRentals.filter((r) => r.booking_status === 'Pending');
  const completedRentals = myRentals.filter(
    (r) => r.booking_status === 'Completed'
  );

  const availableLockers = db.lockers
    .filter((l) => l.status === 'Available')
    .slice(0, 6);
  const totalAvailableCount = db.lockers.filter(
    (l) => l.status === 'Available'
  ).length;

  const primaryActive = activeRentals[0];
  const primaryActiveLocker = primaryActive
    ? db.lockers.find((l) => l.locker_id === primaryActive.locker_id)
    : null;
  const remaining = primaryActive
    ? remainingDaysFromToday(primaryActive.end_date)
    : 0;

  return (
    <div className="space-y-8">
      {/* Executive Welcome Card */}
      <div className="bg-gradient-to-r from-[#0F172A] via-slate-900 to-blue-950 text-white rounded-xl p-6 sm:p-7 border border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">
        <div>
          <p className="text-xs font-medium text-blue-300 mb-1">
            Member Workspace · Account {currentUser.user_id}
          </p>
          <h2 className="font-display font-bold text-xl sm:text-2xl text-white">
            Welcome back, {currentUser.name}
          </h2>
          <p className="mt-1.5 text-sm text-slate-300 max-w-2xl">
            {totalAvailableCount} lockers are currently open across campus &amp; office
            locations. Manage your active allocations or submit a new booking below.
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('browse')}
            className="px-4 py-2.5 text-sm font-medium text-slate-100 border border-slate-700 bg-slate-800/70 hover:bg-slate-800 rounded-lg whitespace-nowrap transition-colors"
          >
            Browse Lockers
          </button>
          <button
            type="button"
            onClick={() => onNavigate('book')}
            className="px-4 py-2.5 text-sm font-semibold text-white bg-[#2563EB] hover:bg-blue-600 rounded-lg whitespace-nowrap transition-colors"
          >
            Book a Locker
          </button>
        </div>
      </div>

      {/* 4 Overview Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Total Bookings
            </p>
            <p className="mt-2 text-3xl font-display font-bold text-[#0F172A] dark:text-white tabular-nums">
              {myRentals.length}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              All-time requests
            </p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center shrink-0">
            <ClipboardList className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Active Lockers
            </p>
            <p className="mt-2 text-3xl font-display font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
              {activeRentals.length}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Currently allocated
            </p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <Lock className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Pending Requests
            </p>
            <p className="mt-2 text-3xl font-display font-bold text-amber-600 dark:text-amber-400 tabular-nums">
              {pendingRentals.length}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Awaiting admin review
            </p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
            <Hourglass className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Completed Rentals
            </p>
            <p className="mt-2 text-3xl font-display font-bold text-[#2563EB] dark:text-blue-400 tabular-nums">
              {completedRentals.length}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Released on record
            </p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-[#2563EB] dark:text-blue-400 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Current Locker Info & Upcoming Expiry + Recent History */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-4">
              <h3 className="font-display font-semibold text-base text-[#0F172A] dark:text-white">
                Current Active Locker
              </h3>
              {primaryActive && (
                <StatusBadge status={remaining < 0 ? 'Overdue' : 'Active'} />
              )}
            </div>

            {primaryActive && primaryActiveLocker ? (
              <div className="space-y-4">
                <div className="p-4 rounded-lg bg-[#F8FAFC] dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-lg bg-[#2563EB] text-white flex items-center justify-center font-mono font-bold text-sm">
                      {primaryActiveLocker.locker_number}
                    </div>
                    <div>
                      <p className="font-semibold text-sm text-slate-900 dark:text-white">
                        {primaryActiveLocker.location}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {primaryActiveLocker.size} · {primaryActive.rental_id}
                      </p>
                    </div>
                  </div>
                  <p className="font-mono text-sm font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                    {formatCurrency(primaryActive.amount)}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>Rental Expiry</span>
                    </p>
                    <p className="mt-1 font-medium text-slate-900 dark:text-slate-100 tabular-nums">
                      {formatDisplayDate(primaryActive.end_date)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" />
                      <span>Remaining Window</span>
                    </p>
                    <p
                      className={`mt-1 font-semibold tabular-nums ${
                        remaining < 0
                          ? 'text-red-600 dark:text-red-400'
                          : remaining <= 3
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      {remaining < 0
                        ? `Overdue by ${Math.abs(remaining)} days`
                        : `${remaining} days left`}
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="py-8 text-center border border-dashed border-slate-200 dark:border-slate-700 rounded-lg">
                <Lock className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  No active locker currently allocated
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Browse available bays to submit a new reservation.
                </p>
              </div>
            )}
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center">
            <button
              type="button"
              onClick={() =>
                onNavigate(primaryActive ? 'active-locker' : 'browse')
              }
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2563EB] dark:text-blue-400 hover:underline"
            >
              <span>
                {primaryActive ? 'Manage Active Locker' : 'Find Available Locker'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Recent Booking History */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <h3 className="font-display font-semibold text-base text-[#0F172A] dark:text-white">
              Recent Booking History
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('my-bookings')}
              className="text-xs font-semibold text-[#2563EB] dark:text-blue-400 hover:underline"
            >
              View All Bookings
            </button>
          </div>

          {myRentals.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              You haven&apos;t submitted any bookings yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/60 text-xs font-medium text-slate-500 dark:text-slate-400">
                    <th className="py-3 px-4">Booking ID</th>
                    <th className="py-3 px-4">Locker</th>
                    <th className="py-3 px-4">Period</th>
                    <th className="py-3 px-4 text-right">Amount</th>
                    <th className="py-3 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                  {myRentals.slice(0, 5).map((r) => {
                    const locker = db.lockers.find(
                      (l) => l.locker_id === r.locker_id
                    );
                    return (
                      <tr
                        key={r.rental_id}
                        className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50"
                      >
                        <td className="py-3 px-4 font-mono text-xs font-medium text-slate-900 dark:text-slate-100">
                          {r.rental_id}
                        </td>
                        <td className="py-3 px-4 font-medium text-slate-900 dark:text-slate-100">
                          {locker?.locker_number ?? r.locker_id}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                          {formatDisplayDate(r.start_date)} –{' '}
                          {formatDisplayDate(r.end_date)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-xs font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                          {formatCurrency(r.amount)}
                        </td>
                        <td className="py-3 px-4">
                          <StatusBadge status={r.booking_status} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Available Lockers Preview */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <div>
            <h3 className="font-display font-semibold text-base text-[#0F172A] dark:text-white">
              Available Lockers Preview
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Select an available compartment below to reserve immediately.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('browse')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2563EB] dark:text-blue-400 hover:underline"
          >
            <span>Explore all {totalAvailableCount} available</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {availableLockers.map((locker) => (
            <div
              key={locker.locker_id}
              className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/50 rounded-xl p-4 hover:border-blue-300 dark:hover:border-blue-700 transition-colors flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-bold text-base text-[#0F172A] dark:text-white">
                    {locker.locker_number}
                  </span>
                  <StatusBadge status={locker.status} />
                </div>
                <p className="mt-2 text-sm font-medium text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>{locker.location}</span>
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {locker.locker_id} · {locker.size} Size
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <span className="font-mono text-sm font-semibold text-[#0F172A] dark:text-white tabular-nums">
                  {formatCurrency(locker.price)}
                  <span className="text-xs font-sans font-normal text-slate-500 dark:text-slate-400">
                    /day
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => onSelectLockerToBook(locker.locker_id)}
                  className="px-3 py-1.5 text-xs font-semibold text-white bg-[#2563EB] hover:bg-blue-700 rounded-lg transition-colors"
                >
                  Select Locker
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
