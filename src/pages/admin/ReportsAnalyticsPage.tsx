import { useMemo, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { useAppStore } from '../../store/AppContext';
import { addDays, formatCurrency, getTodayString } from '../../utils/dateUtils';

type ReportType =
  | 'total-lockers'
  | 'available-lockers'
  | 'occupied-lockers'
  | 'user-registrations'
  | 'bookings'
  | 'monthly-rentals'
  | 'revenue'
  | 'maintenance';

const REPORT_OPTIONS: { id: ReportType; label: string; description: string }[] = [
  {
    id: 'total-lockers',
    label: 'Total Locker Report',
    description: 'Complete inventory of all physical lockers, locations, sizes, and rates.',
  },
  {
    id: 'available-lockers',
    label: 'Available Locker Report',
    description: 'All currently open bays ready for user booking.',
  },
  {
    id: 'occupied-lockers',
    label: 'Occupied Locker Report',
    description: 'Lockers currently allocated to active occupants.',
  },
  {
    id: 'user-registrations',
    label: 'User Registration Report',
    description: 'Registered member accounts within the selected date window.',
  },
  {
    id: 'bookings',
    label: 'Booking Report',
    description: 'All booking requests and outcomes filtered by booking date.',
  },
  {
    id: 'monthly-rentals',
    label: 'Monthly Rental Report',
    description: 'Aggregated monthly booking volume and active/completed counts.',
  },
  {
    id: 'revenue',
    label: 'Revenue Report',
    description: 'Simulated payment transactions and total collected rental revenue.',
  },
  {
    id: 'maintenance',
    label: 'Maintenance Report',
    description: 'Hardware repair logs, start dates, and completion status.',
  },
];

export function ReportsAnalyticsPage() {
  const { db, pushToast } = useAppStore();
  const today = getTodayString();
  const [reportType, setReportType] = useState<ReportType>('total-lockers');
  const [fromDate, setFromDate] = useState(addDays(today, -180));
  const [toDate, setToDate] = useState(addDays(today, 30));

  const tableData = useMemo((): { headers: string[]; rows: (string | number)[][] } => {
    const inRange = (d?: string) => {
      if (!d) return false;
      return d >= fromDate && d <= toDate;
    };

    switch (reportType) {
      case 'total-lockers':
        return {
          headers: ['Locker ID', 'Number', 'Location', 'Size', 'Price/Day', 'Status'],
          rows: db.lockers.map((l) => [
            l.locker_id,
            l.locker_number,
            l.location,
            l.size,
            formatCurrency(l.price),
            l.status,
          ]),
        };
      case 'available-lockers':
        return {
          headers: ['Locker ID', 'Number', 'Location', 'Size', 'Price/Day'],
          rows: db.lockers
            .filter((l) => l.status === 'Available')
            .map((l) => [
              l.locker_id,
              l.locker_number,
              l.location,
              l.size,
              formatCurrency(l.price),
            ]),
        };
      case 'occupied-lockers':
        return {
          headers: ['Locker ID', 'Number', 'Location', 'Current Occupant', 'Rental End'],
          rows: db.lockers
            .filter((l) => l.status === 'Occupied')
            .map((l) => {
              const active = db.locker_rentals.find(
                (r) => r.locker_id === l.locker_id && r.booking_status === 'Active'
              );
              const user = active
                ? db.users.find((u) => u.user_id === active.user_id)
                : null;
              return [
                l.locker_id,
                l.locker_number,
                l.location,
                user?.name ?? '—',
                active?.end_date ?? '—',
              ];
            }),
        };
      case 'user-registrations':
        return {
          headers: ['User ID', 'Name', 'Email', 'Phone', 'Registered Date', 'Status'],
          rows: db.users
            .filter((u) => u.role === 'user' && inRange(u.registration_date))
            .map((u) => [
              u.user_id,
              u.name,
              u.email,
              u.phone,
              u.registration_date,
              u.status,
            ]),
        };
      case 'bookings':
        return {
          headers: ['Booking ID', 'User', 'Locker', 'Booking Date', 'Start', 'End', 'Amount', 'Status'],
          rows: db.locker_rentals
            .filter((r) => inRange(r.booking_date))
            .map((r) => {
              const user = db.users.find((u) => u.user_id === r.user_id);
              const locker = db.lockers.find((l) => l.locker_id === r.locker_id);
              return [
                r.rental_id,
                user?.name ?? r.user_id,
                locker?.locker_number ?? r.locker_id,
                r.booking_date,
                r.start_date,
                r.end_date,
                formatCurrency(r.amount),
                r.booking_status,
              ];
            }),
        };
      case 'monthly-rentals': {
        const monthMap = new Map<
          string,
          { total: number; active: number; completed: number; amount: number }
        >();
        for (const r of db.locker_rentals) {
          if (!inRange(r.booking_date)) continue;
          const ym = r.booking_date.slice(0, 7);
          const cur = monthMap.get(ym) || {
            total: 0,
            active: 0,
            completed: 0,
            amount: 0,
          };
          cur.total += 1;
          if (r.booking_status === 'Active') cur.active += 1;
          if (r.booking_status === 'Completed') cur.completed += 1;
          if (r.payment_status === 'Paid') cur.amount += r.amount;
          monthMap.set(ym, cur);
        }
        return {
          headers: ['Month', 'Total Bookings', 'Active', 'Completed', 'Simulated Value'],
          rows: Array.from(monthMap.entries())
            .sort((a, b) => a[0].localeCompare(b[0]))
            .map(([ym, stats]) => [
              ym,
              stats.total,
              stats.active,
              stats.completed,
              formatCurrency(stats.amount),
            ]),
        };
      }
      case 'revenue':
        return {
          headers: ['Payment ID', 'Booking ID', 'User', 'Date', 'Method', 'Amount', 'Status'],
          rows: db.payments
            .filter((p) => inRange(p.payment_date))
            .map((p) => {
              const user = db.users.find((u) => u.user_id === p.user_id);
              return [
                p.payment_id,
                p.rental_id,
                user?.name ?? p.user_id,
                p.payment_date,
                p.payment_method,
                formatCurrency(p.amount),
                p.payment_status,
              ];
            }),
        };
      case 'maintenance':
        return {
          headers: ['Ticket ID', 'Locker', 'Issue Description', 'Start Date', 'Completion Date', 'Status'],
          rows: db.maintenance_records
            .filter((m) => inRange(m.start_date))
            .map((m) => {
              const locker = db.lockers.find((l) => l.locker_id === m.locker_id);
              return [
                m.maintenance_id,
                locker?.locker_number ?? m.locker_id,
                m.issue_description,
                m.start_date,
                m.completion_date ?? '—',
                m.status,
              ];
            }),
        };
    }
  }, [db, reportType, fromDate, toDate]);

  const activeMeta = REPORT_OPTIONS.find((r) => r.id === reportType)!;

  const handleExportCsv = () => {
    const escapeCell = (val: string | number) => {
      const s = String(val).replace(/"/g, '""');
      return `"${s}"`;
    };
    const csvLines = [
      tableData.headers.map(escapeCell).join(','),
      ...tableData.rows.map((row) => row.map(escapeCell).join(',')),
    ];
    const blob = new Blob([csvLines.join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `smartlocker-${reportType}-${today}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    pushToast('success', `Exported ${activeMeta.label} as CSV.`);
  };

  const handlePrintPdf = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      <div className="no-print bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {REPORT_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setReportType(opt.id)}
              className={`text-left px-3.5 py-2.5 rounded-lg border text-xs font-medium transition-colors ${
                reportType === opt.id
                  ? 'border-[#2563EB] bg-blue-50 dark:bg-blue-950/60 text-[#2563EB] dark:text-blue-300'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                From Date
              </label>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="px-3 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                To Date
              </label>
              <input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="px-3 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#2563EB] hover:bg-blue-700 rounded-lg"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
            <button
              type="button"
              onClick={handlePrintPdf}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Export / Print PDF</span>
            </button>
          </div>
        </div>
      </div>

      {/* Report Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-display font-bold text-base text-[#0F172A] dark:text-white">
              {activeMeta.label}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {activeMeta.description}
            </p>
          </div>
          <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {tableData.rows.length} rows
          </span>
        </div>

        {tableData.rows.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500 dark:text-slate-400">
            No records match the selected date range.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/60 text-xs font-medium text-slate-500 dark:text-slate-400">
                  {tableData.headers.map((h) => (
                    <th key={h} className="py-3 px-4 whitespace-nowrap">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {tableData.rows.map((row, idx) => (
                  <tr
                    key={idx}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50"
                  >
                    {row.map((cell, cIdx) => (
                      <td
                        key={cIdx}
                        className="py-3 px-4 text-xs text-slate-700 dark:text-slate-300 tabular-nums"
                      >
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
