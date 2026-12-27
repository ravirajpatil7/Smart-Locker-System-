import { useMemo } from 'react';
import {
  ArrowRight,
  Boxes,
  Check,
  CheckCircle2,
  Clock,
  Inbox,
  IndianRupee,
  Lock,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useAppStore } from '../../store/AppContext';
import {
  formatCurrency,
  formatDisplayDate,
  remainingDaysFromToday,
} from '../../utils/dateUtils';

interface AdminDashboardHomeProps {
  onNavigate: (pageId: string) => void;
}

export function AdminDashboardHome({ onNavigate }: AdminDashboardHomeProps) {
  const { db, approveBooking, pushToast } = useAppStore();

  const totalLockers = db.lockers.length;
  const availableLockers = db.lockers.filter(
    (l) => l.status === 'Available'
  ).length;
  const occupiedLockers = db.lockers.filter(
    (l) => l.status === 'Occupied'
  ).length;
  const reservedLockers = db.lockers.filter(
    (l) => l.status === 'Reserved'
  ).length;
  const maintenanceLockers = db.lockers.filter(
    (l) => l.status === 'Maintenance'
  ).length;

  const registeredUsers = db.users.filter((u) => u.role === 'user');
  const pendingRequests = db.locker_rentals.filter(
    (r) => r.booking_status === 'Pending'
  );
  const overdueCount = db.locker_rentals.filter(
    (r) =>
      r.booking_status === 'Active' && remainingDaysFromToday(r.end_date) < 0
  ).length;

  const totalRevenue = db.payments
    .filter((p) => p.payment_status === 'Paid')
    .reduce((acc, p) => acc + p.amount, 0);

  const occupancyRate =
    totalLockers > 0 ? Math.round((occupiedLockers / totalLockers) * 100) : 0;

  const locationStats = useMemo(() => {
    const map = new Map<
      string,
      {
        location: string;
        available: number;
        occupied: number;
        maintenance: number;
        total: number;
      }
    >();
    for (const l of db.lockers) {
      const entry = map.get(l.location) || {
        location: l.location,
        available: 0,
        occupied: 0,
        maintenance: 0,
        total: 0,
      };
      entry.total += 1;
      if (l.status === 'Available') entry.available += 1;
      else if (l.status === 'Occupied' || l.status === 'Reserved')
        entry.occupied += 1;
      else entry.maintenance += 1;
      map.set(l.location, entry);
    }
    return Array.from(map.values());
  }, [db.lockers]);

  const monthlySeries = useMemo(() => {
    const now = new Date();
    const months: {
      key: string;
      label: string;
      bookings: number;
      revenue: number;
    }[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleDateString('en-US', { month: 'short' });
      months.push({ key, label, bookings: 0, revenue: 0 });
    }
    for (const r of db.locker_rentals) {
      const ym = r.booking_date.slice(0, 7);
      const bucket = months.find((m) => m.key === ym);
      if (bucket) {
        bucket.bookings += 1;
      }
    }
    for (const p of db.payments) {
      if (p.payment_status !== 'Paid') continue;
      const ym = p.payment_date.slice(0, 7);
      const bucket = months.find((m) => m.key === ym);
      if (bucket) {
        bucket.revenue += p.amount;
      }
    }
    return months;
  }, [db.locker_rentals, db.payments]);

  const maxBookings = Math.max(1, ...monthlySeries.map((m) => m.bookings));
  const maxRevenue = Math.max(1, ...monthlySeries.map((m) => m.revenue));

  // SVG Area + Line chart geometry for Monthly Revenue
  const chartW = 520;
  const chartH = 160;
  const padX = 28;
  const padY = 20;
  const plotW = chartW - padX * 2;
  const plotH = chartH - padY * 2;

  const revenuePoints = monthlySeries.map((m, i) => {
    const x =
      padX +
      (monthlySeries.length > 1
        ? (i / (monthlySeries.length - 1)) * plotW
        : plotW / 2);
    const y = padY + plotH - (m.revenue / maxRevenue) * plotH;
    return { x, y, ...m };
  });

  const linePath = revenuePoints
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x} ${pt.y}`)
    .join(' ');
  const areaPath =
    revenuePoints.length > 0
      ? `${linePath} L ${revenuePoints[revenuePoints.length - 1].x} ${
          padY + plotH
        } L ${revenuePoints[0].x} ${padY + plotH} Z`
      : '';

  // Donut chart geometry
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const segments = [
    { label: 'Available', count: availableLockers, color: '#16A34A' },
    { label: 'Occupied', count: occupiedLockers, color: '#DC2626' },
    { label: 'Reserved', count: reservedLockers, color: '#D97706' },
    { label: 'Maintenance', count: maintenanceLockers, color: '#64748B' },
  ];
  let cumulativeOffset = 0;

  return (
    <div className="space-y-8">
      {/* Executive Summary Banner */}
      <div className="bg-gradient-to-r from-[#0F172A] via-slate-900 to-blue-950 text-white rounded-xl p-6 sm:p-7 border border-slate-800 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
        <div>
          <p className="text-xs font-medium text-blue-300 mb-1">
            Operations Control Center · {occupancyRate}% Facility Utilization
          </p>
          <h2 className="font-display font-bold text-xl sm:text-2xl text-white">
            Smart Locker Network Overview
          </h2>
          <p className="mt-1.5 text-sm text-slate-300 max-w-2xl">
            {pendingRequests.length} pending booking requests awaiting review,{' '}
            {overdueCount} overdue rentals flagged, and {availableLockers} units open
            for immediate allocation.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('requests')}
            className="px-4 py-2.5 text-sm font-semibold text-white bg-[#2563EB] hover:bg-blue-600 rounded-lg whitespace-nowrap transition-colors"
          >
            Review Requests ({pendingRequests.length})
          </button>
          <button
            type="button"
            onClick={() => onNavigate('reports')}
            className="px-4 py-2.5 text-sm font-medium text-slate-100 border border-slate-700 bg-slate-800/70 hover:bg-slate-800 rounded-lg whitespace-nowrap transition-colors"
          >
            Export Reports
          </button>
        </div>
      </div>

      {/* 8 Statistics Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-5">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Total Lockers
            </p>
            <p className="mt-2 text-2xl sm:text-3xl font-display font-bold text-[#0F172A] dark:text-white tabular-nums">
              {totalLockers}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              6 facility zones
            </p>
          </div>
          <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center shrink-0">
            <Boxes className="w-4 h-4" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Available Lockers
            </p>
            <p className="mt-2 text-2xl sm:text-3xl font-display font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
              {availableLockers}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {totalLockers > 0
                ? Math.round((availableLockers / totalLockers) * 100)
                : 0}
              % open capacity
            </p>
          </div>
          <div className="w-9 h-9 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-4 h-4" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Occupied Lockers
            </p>
            <p className="mt-2 text-2xl sm:text-3xl font-display font-bold text-red-600 dark:text-red-400 tabular-nums">
              {occupiedLockers}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {occupancyRate}% utilization
            </p>
          </div>
          <div className="w-9 h-9 rounded-lg bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0">
            <Lock className="w-4 h-4" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Reserved Lockers
            </p>
            <p className="mt-2 text-2xl sm:text-3xl font-display font-bold text-amber-600 dark:text-amber-400 tabular-nums">
              {reservedLockers}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Future allocations
            </p>
          </div>
          <div className="w-9 h-9 rounded-lg bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
            <Clock className="w-4 h-4" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Maintenance Lockers
            </p>
            <p className="mt-2 text-2xl sm:text-3xl font-display font-bold text-slate-600 dark:text-slate-300 tabular-nums">
              {maintenanceLockers}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Hardware service
            </p>
          </div>
          <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0">
            <Wrench className="w-4 h-4" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Total Registered Users
            </p>
            <p className="mt-2 text-2xl sm:text-3xl font-display font-bold text-[#0F172A] dark:text-white tabular-nums">
              {registeredUsers.length}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {registeredUsers.filter((u) => u.status === 'Active').length} active
            </p>
          </div>
          <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center shrink-0">
            <Users className="w-4 h-4" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Pending Requests
            </p>
            <p className="mt-2 text-2xl sm:text-3xl font-display font-bold text-amber-600 dark:text-amber-400 tabular-nums">
              {pendingRequests.length}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Approval queue
            </p>
          </div>
          <div className="w-9 h-9 rounded-lg bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
            <Inbox className="w-4 h-4" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Total Revenue (Simulated)
            </p>
            <p className="mt-2 text-2xl sm:text-3xl font-display font-bold text-[#2563EB] dark:text-blue-400 tabular-nums">
              {formatCurrency(totalRevenue)}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Settled prototype INR
            </p>
          </div>
          <div className="w-9 h-9 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-[#2563EB] dark:text-blue-400 flex items-center justify-center shrink-0">
            <IndianRupee className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* 4 Charts Grid */}
      <div className="grid lg:grid-cols-12 gap-6">
        {/* 1. Locker Occupancy by Facility */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
            <div>
              <h3 className="font-display font-semibold text-base text-[#0F172A] dark:text-white">
                Locker Occupancy by Location
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Real-time distribution across facility zones
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs text-slate-600 dark:text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-emerald-600" />
                Available
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-red-600" />
                Occupied
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-slate-400 dark:bg-slate-600" />
                Maint.
              </span>
            </div>
          </div>

          <div className="space-y-3.5">
            {locationStats.map((loc) => {
              const availPct = (loc.available / loc.total) * 100;
              const occPct = (loc.occupied / loc.total) * 100;
              const maintPct = (loc.maintenance / loc.total) * 100;
              return (
                <div key={loc.location}>
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="font-medium text-slate-800 dark:text-slate-200">
                      {loc.location}
                    </span>
                    <span className="font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                      {loc.occupied}/{loc.total} occupied · {loc.available} open
                    </span>
                  </div>
                  <div className="h-3 w-full rounded-md bg-slate-100 dark:bg-slate-800 overflow-hidden flex">
                    <div
                      style={{ width: `${availPct}%` }}
                      className="bg-emerald-600 h-full"
                    />
                    <div
                      style={{ width: `${occPct}%` }}
                      className="bg-red-600 h-full"
                    />
                    <div
                      style={{ width: `${maintPct}%` }}
                      className="bg-slate-400 dark:bg-slate-600 h-full"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 2. Locker Status Distribution Donut */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col justify-between">
          <div>
            <h3 className="font-display font-semibold text-base text-[#0F172A] dark:text-white">
              Locker Status Distribution
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Live breakdown of all {totalLockers} physical lockers
            </p>
          </div>

          <div className="my-4 flex flex-col sm:flex-row items-center justify-center gap-8">
            <div className="relative w-36 h-36 shrink-0">
              <svg viewBox="0 0 140 140" className="w-full h-full -rotate-90">
                <circle
                  cx="70"
                  cy="70"
                  r={radius}
                  fill="none"
                  className="stroke-slate-200 dark:stroke-slate-800"
                  strokeWidth="18"
                />
                {segments.map((seg) => {
                  const pct = totalLockers > 0 ? seg.count / totalLockers : 0;
                  const dash = pct * circumference;
                  const offset = cumulativeOffset;
                  cumulativeOffset += dash;
                  if (seg.count === 0) return null;
                  return (
                    <circle
                      key={seg.label}
                      cx="70"
                      cy="70"
                      r={radius}
                      fill="none"
                      stroke={seg.color}
                      strokeWidth="18"
                      strokeDasharray={`${dash} ${circumference}`}
                      strokeDashoffset={-offset}
                    />
                  );
                })}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-display font-bold text-2xl text-[#0F172A] dark:text-white tabular-nums">
                  {totalLockers}
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  Lockers
                </span>
              </div>
            </div>

            <div className="space-y-2.5 w-full sm:w-auto">
              {segments.map((seg) => {
                const pct =
                  totalLockers > 0
                    ? Math.round((seg.count / totalLockers) * 100)
                    : 0;
                return (
                  <div
                    key={seg.label}
                    className="flex items-center justify-between gap-6 text-sm"
                  >
                    <span className="inline-flex items-center gap-2 text-slate-700 dark:text-slate-300">
                      <span
                        className="w-2.5 h-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: seg.color }}
                      />
                      <span>{seg.label}</span>
                    </span>
                    <span className="font-mono text-xs font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                      {seg.count} ({pct}%)
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* 3. Monthly Booking Chart */}
        <div className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
          <h3 className="font-display font-semibold text-base text-[#0F172A] dark:text-white">
            Monthly Booking Volume
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-6">
            Six-month booking activity across all facilities
          </p>

          <div className="h-48 flex items-end justify-between gap-3 pt-4 border-b border-slate-200 dark:border-slate-800">
            {monthlySeries.map((m) => {
              const heightPct = Math.max(8, (m.bookings / maxBookings) * 100);
              return (
                <div
                  key={m.key}
                  className="flex-1 flex flex-col items-center justify-end h-full gap-2"
                >
                  <span className="font-mono text-xs font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                    {m.bookings}
                  </span>
                  <div
                    style={{ height: `${heightPct}%` }}
                    className="w-full max-w-[44px] bg-[#2563EB] dark:bg-blue-500 rounded-t-md transition-all"
                  />
                </div>
              );
            })}
          </div>
          <div className="flex justify-between gap-3 pt-2">
            {monthlySeries.map((m) => (
              <span
                key={m.key}
                className="flex-1 text-center text-xs text-slate-500 dark:text-slate-400 font-medium"
              >
                {m.label}
              </span>
            ))}
          </div>
        </div>

        {/* 4. Revenue Area + Line Chart */}
        <div className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
          <div className="flex items-start justify-between gap-2 mb-4">
            <div>
              <h3 className="font-display font-semibold text-base text-[#0F172A] dark:text-white">
                Monthly Revenue Trend (Simulated)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Paid rental collections in INR over the past six months
              </p>
            </div>
            <span className="font-mono text-xs font-semibold text-[#2563EB] dark:text-blue-400 tabular-nums">
              {formatCurrency(totalRevenue)} total
            </span>
          </div>

          <div className="w-full overflow-hidden">
            <svg viewBox={`0 0 ${chartW} ${chartH}`} className="w-full h-48">
              <defs>
                <linearGradient id="revAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#2563EB" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="#2563EB" stopOpacity="0.02" />
                </linearGradient>
              </defs>
              {[0.25, 0.5, 0.75, 1].map((t) => {
                const y = padY + plotH * (1 - t);
                return (
                  <line
                    key={t}
                    x1={padX}
                    x2={chartW - padX}
                    y1={y}
                    y2={y}
                    className="stroke-slate-200 dark:stroke-slate-800"
                    strokeDasharray="3 3"
                  />
                );
              })}
              {areaPath && <path d={areaPath} fill="url(#revAreaGrad)" />}
              {linePath && (
                <path
                  d={linePath}
                  fill="none"
                  stroke="#2563EB"
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
              )}
              {revenuePoints.map((pt) => (
                <g key={pt.key}>
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r="4"
                    className="fill-[#2563EB] stroke-white dark:stroke-slate-900"
                    strokeWidth="2"
                  />
                  <text
                    x={pt.x}
                    y={Math.max(12, pt.y - 9)}
                    textAnchor="middle"
                    className="fill-slate-600 dark:fill-slate-300 text-[10px] font-mono"
                  >
                    ₹{Math.round(pt.revenue).toLocaleString('en-IN')}
                  </text>
                </g>
              ))}
            </svg>
            <div className="flex justify-between px-4 pt-1">
              {monthlySeries.map((m) => (
                <span
                  key={m.key}
                  className="text-xs text-slate-500 dark:text-slate-400 font-medium"
                >
                  {m.label}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Action Feeds: Pending Requests + Recent Users */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div>
              <h3 className="font-display font-semibold text-base text-[#0F172A] dark:text-white">
                Pending Booking Requests
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {pendingRequests.length} awaiting administrator review
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('requests')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] dark:text-blue-400 hover:underline"
            >
              <span>Review Queue</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {pendingRequests.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              All pending booking requests have been processed.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {pendingRequests.slice(0, 5).map((req) => {
                const user = db.users.find((u) => u.user_id === req.user_id);
                const locker = db.lockers.find(
                  (l) => l.locker_id === req.locker_id
                );
                return (
                  <div
                    key={req.rental_id}
                    className="px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/50"
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {user?.name ?? req.user_id}{' '}
                        <span className="font-mono text-xs text-[#2563EB] dark:text-blue-400 ml-1">
                          {locker?.locker_number}
                        </span>
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {req.rental_id} · {formatDisplayDate(req.start_date)} –{' '}
                        {formatDisplayDate(req.end_date)} ·{' '}
                        {formatCurrency(req.amount)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          const res = approveBooking(req.rental_id);
                          if (!res.ok) pushToast('error', res.message);
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-md"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Approve</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onNavigate('requests')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>Inspect</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Recent User Registrations */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <h3 className="font-display font-semibold text-base text-[#0F172A] dark:text-white">
              Recent User Registrations
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('users')}
              className="text-xs font-semibold text-[#2563EB] dark:text-blue-400 hover:underline"
            >
              Manage Users
            </button>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {registeredUsers.slice(0, 5).map((u) => (
              <div
                key={u.user_id}
                className="px-6 py-3.5 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                    {u.name}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {u.email} · {formatDisplayDate(u.registration_date)}
                  </p>
                </div>
                <StatusBadge status={u.status} />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Bookings Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h3 className="font-display font-semibold text-base text-[#0F172A] dark:text-white">
            Recent Bookings Ledger
          </h3>
          <button
            type="button"
            onClick={() => onNavigate('all-bookings')}
            className="text-xs font-semibold text-[#2563EB] dark:text-blue-400 hover:underline"
          >
            View All Bookings
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/60 text-xs font-medium text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4">Booking ID</th>
                <th className="py-3 px-4">User</th>
                <th className="py-3 px-4">Locker</th>
                <th className="py-3 px-4">Dates</th>
                <th className="py-3 px-4 text-right">Amount</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              {db.locker_rentals.slice(0, 6).map((r) => {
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
                    <td className="py-3 px-4 text-slate-800 dark:text-slate-200">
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
                      <StatusBadge status={r.booking_status} />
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
