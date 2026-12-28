import React, { useState } from 'react';
import { CheckCircle2, Plus } from 'lucide-react';
import { Modal } from '../../components/ui/Modal';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useAppStore } from '../../store/AppContext';
import { formatDisplayDate, getTodayString } from '../../utils/dateUtils';

export function MaintenancePage() {
  const { db, reportMaintenance, completeMaintenance } = useAppStore();
  const [reportOpen, setReportOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<
    'All' | 'In Progress' | 'Completed'
  >('All');

  const eligibleLockers = db.lockers.filter(
    (l) => l.status !== 'Maintenance' && l.status !== 'Occupied'
  );

  const [lockerId, setLockerId] = useState(eligibleLockers[0]?.locker_id || '');
  const [issueDescription, setIssueDescription] = useState('');
  const [startDate, setStartDate] = useState(getTodayString());
  const [formError, setFormError] = useState('');

  const records = db.maintenance_records.filter((m) =>
    statusFilter === 'All' ? true : m.status === statusFilter
  );

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lockerId) {
      setFormError('Select a locker to report.');
      return;
    }
    if (issueDescription.trim().length < 5) {
      setFormError('Describe the hardware or lock fault (min. 5 characters).');
      return;
    }
    const res = await reportMaintenance({ lockerId, issueDescription, startDate });
    if (!res.ok) {
      setFormError(res.message);
    } else {
      setFormError('');
      setIssueDescription('');
      setReportOpen(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
          {(['All', 'In Progress', 'Completed'] as const).map((st) => (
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

        <button
          type="button"
          onClick={() => {
            setLockerId(eligibleLockers[0]?.locker_id || '');
            setFormError('');
            setReportOpen(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#2563EB] hover:bg-blue-700 rounded-lg"
        >
          <Plus className="w-4 h-4" />
          <span>Report Damaged Locker</span>
        </button>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/60 text-xs font-medium text-slate-500 dark:text-slate-400">
                <th className="py-3.5 px-4">Ticket ID</th>
                <th className="py-3.5 px-4">Locker</th>
                <th className="py-3.5 px-4">Issue Description</th>
                <th className="py-3.5 px-4">Start Date</th>
                <th className="py-3.5 px-4">Completion Date</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              {records.map((m) => {
                const locker = db.lockers.find(
                  (l) => l.locker_id === m.locker_id
                );
                return (
                  <tr
                    key={m.maintenance_id}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50"
                  >
                    <td className="py-3.5 px-4 font-mono text-xs font-semibold text-slate-900 dark:text-slate-100">
                      {m.maintenance_id}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                        {locker?.locker_number ?? m.locker_id}
                      </span>
                      <span className="block text-xs text-slate-500 dark:text-slate-400">
                        {locker?.location}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-700 dark:text-slate-300 max-w-md">
                      {m.issue_description}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                      {formatDisplayDate(m.start_date)}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                      {formatDisplayDate(m.completion_date)}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={m.status} />
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      {m.status === 'In Progress' && (
                        <button
                          type="button"
                          onClick={() =>
                            completeMaintenance(
                              m.maintenance_id,
                              getTodayString()
                            )
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 rounded-md"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Complete Repair</span>
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Report Maintenance Modal */}
      <Modal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        title="Report Damaged Locker"
        subtitle="Lockers placed under maintenance are blocked from new bookings."
      >
        <form onSubmit={handleReportSubmit} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800 text-sm text-red-700 dark:text-red-300">
              {formError}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Select Locker
            </label>
            <select
              value={lockerId}
              onChange={(e) => setLockerId(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            >
              {eligibleLockers.map((l) => (
                <option key={l.locker_id} value={l.locker_id}>
                  {l.locker_number} — {l.location} ({l.status})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Maintenance Start Date
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Maintenance Description
            </label>
            <textarea
              rows={3}
              value={issueDescription}
              onChange={(e) => setIssueDescription(e.target.value)}
              placeholder="Describe lock mechanism, keypad, or door damage..."
              className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setReportOpen(false)}
              className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-semibold text-white bg-[#2563EB] hover:bg-blue-700 rounded-lg"
            >
              Log Maintenance
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
