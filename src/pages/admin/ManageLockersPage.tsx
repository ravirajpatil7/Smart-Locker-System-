import React, { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2, Wrench } from 'lucide-react';
import { Modal } from '../../components/ui/Modal';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useAppStore } from '../../store/AppContext';
import { Locker, LockerSize, LockerStatus } from '../../types/locker';
import { formatCurrency, getTodayString } from '../../utils/dateUtils';

const LOCATIONS = [
  'Main Library',
  'Engineering Block A',
  'Student Hostel North',
  'Central Admin Hub',
  'Innovation Center',
  'Mall Atrium West',
];

export function ManageLockersPage() {
  const {
    db,
    addLocker,
    updateLocker,
    deleteLocker,
    reportMaintenance,
    pushToast,
  } = useAppStore();

  const [search, setSearch] = useState('');
  const [locationFilter, setLocationFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState<'All' | LockerStatus>('All');
  const [page, setPage] = useState(1);
  const pageSize = 15;

  const [modalOpen, setModalOpen] = useState(false);
  const [editingLocker, setEditingLocker] = useState<Locker | null>(null);
  const [formError, setFormError] = useState('');
  const [form, setForm] = useState({
    locker_number: '',
    location: LOCATIONS[0],
    size: 'Medium' as LockerSize,
    price: '50',
    status: 'Available' as LockerStatus,
    description: '',
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.lockers.filter((l) => {
      if (
        q &&
        !l.locker_number.toLowerCase().includes(q) &&
        !l.locker_id.toLowerCase().includes(q) &&
        !l.location.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (locationFilter !== 'All' && l.location !== locationFilter) return false;
      if (statusFilter !== 'All' && l.status !== statusFilter) return false;
      return true;
    });
  }, [db.lockers, search, locationFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const visible = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const openAddModal = () => {
    setEditingLocker(null);
    setFormError('');
    setForm({
      locker_number: `L${String(db.lockers.length + 1).padStart(3, '0')}`,
      location: LOCATIONS[0],
      size: 'Medium',
      price: '50',
      status: 'Available',
      description: 'Standard campus storage compartment.',
    });
    setModalOpen(true);
  };

  const openEditModal = (locker: Locker) => {
    setEditingLocker(locker);
    setFormError('');
    setForm({
      locker_number: locker.locker_number,
      location: locker.location,
      size: locker.size,
      price: String(locker.price),
      status: locker.status,
      description: locker.description,
    });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const numericPrice = Number(form.price);
    if (!form.locker_number.trim()) {
      setFormError('Locker number is required.');
      return;
    }
    if (!form.location.trim()) {
      setFormError('Location is required.');
      return;
    }
    if (Number.isNaN(numericPrice) || numericPrice <= 0) {
      setFormError('Daily price must be greater than ₹0.');
      return;
    }
    if (!form.description.trim()) {
      setFormError('Description is required.');
      return;
    }

    const res = editingLocker
      ? updateLocker(editingLocker.locker_id, {
          locker_number: form.locker_number,
          location: form.location,
          size: form.size,
          price: numericPrice,
          status: form.status,
          description: form.description,
        })
      : addLocker({
          locker_number: form.locker_number,
          location: form.location,
          size: form.size,
          price: numericPrice,
          status: form.status,
          description: form.description,
        });

    if (!res.ok) {
      setFormError(res.message);
    } else {
      setModalOpen(false);
    }
  };

  const handleDelete = (locker: Locker) => {
    const res = deleteLocker(locker.locker_id);
    if (!res.ok) {
      pushToast('error', res.message);
    }
  };

  const handleQuickMaintenance = (locker: Locker) => {
    if (locker.status === 'Occupied') {
      pushToast(
        'error',
        `Cannot place occupied locker ${locker.locker_number} into maintenance before releasing its active rental.`
      );
      return;
    }
    reportMaintenance({
      lockerId: locker.locker_id,
      issueDescription: 'Flagged for inspection from Manage Lockers console.',
      startDate: getTodayString(),
    });
  };

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative min-w-[220px] flex-1 max-w-xs">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search locker number or ID..."
              className="w-full pl-10 pr-3.5 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
          </div>

          <select
            value={locationFilter}
            onChange={(e) => {
              setLocationFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter location"
            className="px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
          >
            <option value="All">All Locations</option>
            {LOCATIONS.map((loc) => (
              <option key={loc} value={loc}>
                {loc}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as 'All' | LockerStatus);
              setPage(1);
            }}
            aria-label="Filter status"
            className="px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
          >
            <option value="All">All Statuses</option>
            <option value="Available">Available</option>
            <option value="Occupied">Occupied</option>
            <option value="Reserved">Reserved</option>
            <option value="Maintenance">Maintenance</option>
          </select>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#2563EB] hover:bg-blue-700 rounded-lg whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Locker</span>
        </button>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/60 text-xs font-medium text-slate-500 dark:text-slate-400">
                <th className="py-3.5 px-4">Locker ID</th>
                <th className="py-3.5 px-4">Number</th>
                <th className="py-3.5 px-4">Location</th>
                <th className="py-3.5 px-4">Size</th>
                <th className="py-3.5 px-4 text-right">Daily Price</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              {visible.map((l) => (
                <tr
                  key={l.locker_id}
                  className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50"
                >
                  <td className="py-3 px-4 font-mono text-xs text-slate-500 dark:text-slate-400">
                    {l.locker_id}
                  </td>
                  <td className="py-3 px-4 font-mono font-semibold text-slate-900 dark:text-slate-100">
                    {l.locker_number}
                  </td>
                  <td className="py-3 px-4 text-slate-700 dark:text-slate-300">
                    {l.location}
                  </td>
                  <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                    {l.size}
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-xs font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                    {formatCurrency(l.price)}
                  </td>
                  <td className="py-3 px-4">
                    <StatusBadge status={l.status} />
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditModal(l)}
                        aria-label={`Edit ${l.locker_number}`}
                        className="p-1.5 text-slate-600 dark:text-slate-300 hover:text-[#2563EB] dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/50 rounded-md"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      {l.status !== 'Maintenance' && (
                        <button
                          type="button"
                          onClick={() => handleQuickMaintenance(l)}
                          title="Mark under maintenance"
                          aria-label={`Mark ${l.locker_number} maintenance`}
                          className="p-1.5 text-slate-600 dark:text-slate-300 hover:text-amber-700 dark:hover:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/50 rounded-md"
                        >
                          <Wrench className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDelete(l)}
                        aria-label={`Delete ${l.locker_number}`}
                        className="p-1.5 text-slate-600 dark:text-slate-300 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 rounded-md"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              Page {safePage} of {totalPages} ({filtered.length} lockers)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1.5 text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-lg disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-3 py-1.5 text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-lg disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Add / Edit Locker Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={
          editingLocker
            ? `Edit Locker — ${editingLocker.locker_number}`
            : 'Add New Locker'
        }
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800 text-sm text-red-700 dark:text-red-300">
              {formError}
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Locker Number
              </label>
              <input
                type="text"
                value={form.locker_number}
                onChange={(e) =>
                  setForm({ ...form, locker_number: e.target.value })
                }
                placeholder="L101"
                className="w-full px-3.5 py-2.5 text-sm font-mono bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Location
              </label>
              <select
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              >
                {LOCATIONS.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Size
              </label>
              <select
                value={form.size}
                onChange={(e) =>
                  setForm({ ...form, size: e.target.value as LockerSize })
                }
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              >
                <option value="Small">Small</option>
                <option value="Medium">Medium</option>
                <option value="Large">Large</option>
                <option value="Extra Large">Extra Large</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Price / Day (₹)
              </label>
              <input
                type="number"
                step="5"
                min="1"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                className="w-full px-3.5 py-2.5 text-sm font-mono bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Status
              </label>
              <select
                value={form.status}
                onChange={(e) =>
                  setForm({ ...form, status: e.target.value as LockerStatus })
                }
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              >
                <option value="Available">Available</option>
                <option value="Occupied">Occupied</option>
                <option value="Reserved">Reserved</option>
                <option value="Maintenance">Maintenance</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Description
            </label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
              className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm font-semibold text-white bg-[#2563EB] hover:bg-blue-700 rounded-lg"
            >
              {editingLocker ? 'Save Changes' : 'Create Locker'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
