import { useMemo, useState } from 'react';
import { MapPin, Search } from 'lucide-react';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useAppStore } from '../../store/AppContext';
import { LockerSize, LockerStatus } from '../../types/locker';
import { formatCurrency } from '../../utils/dateUtils';

interface BrowseLockersPageProps {
  onSelectLockerToBook: (lockerId: string) => void;
}

export function BrowseLockersPage({
  onSelectLockerToBook,
}: BrowseLockersPageProps) {
  const { db } = useAppStore();
  const [search, setSearch] = useState('');
  const [locationFilter, setLocationFilter] = useState('All');
  const [sizeFilter, setSizeFilter] = useState<'All' | LockerSize>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | LockerStatus>('All');
  const [priceFilter, setPriceFilter] = useState<'All' | 'low' | 'mid' | 'high'>(
    'All'
  );
  const [page, setPage] = useState(1);
  const pageSize = 16;

  const locations = useMemo(
    () => ['All', ...Array.from(new Set(db.lockers.map((l) => l.location)))],
    [db.lockers]
  );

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
      if (sizeFilter !== 'All' && l.size !== sizeFilter) return false;
      if (statusFilter !== 'All' && l.status !== statusFilter) return false;
      if (priceFilter === 'low' && l.price >= 50) return false;
      if (priceFilter === 'mid' && (l.price < 50 || l.price > 80)) return false;
      if (priceFilter === 'high' && l.price <= 80) return false;
      return true;
    });
  }, [db.lockers, search, locationFilter, sizeFilter, statusFilter, priceFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const visible = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const resetFilters = () => {
    setSearch('');
    setLocationFilter('All');
    setSizeFilter('All');
    setStatusFilter('All');
    setPriceFilter('All');
    setPage(1);
  };

  return (
    <div className="space-y-6">
      {/* Search and Filters */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="lg:col-span-2 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search locker number (e.g. L001, L042)..."
              className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
          </div>

          <select
            value={locationFilter}
            onChange={(e) => {
              setLocationFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by location"
            className="px-3 py-2.5 text-sm border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
          >
            {locations.map((loc) => (
              <option key={loc} value={loc}>
                {loc === 'All' ? 'All Locations' : loc}
              </option>
            ))}
          </select>

          <select
            value={sizeFilter}
            onChange={(e) => {
              setSizeFilter(e.target.value as 'All' | LockerSize);
              setPage(1);
            }}
            aria-label="Filter by locker size"
            className="px-3 py-2.5 text-sm border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
          >
            <option value="All">All Sizes</option>
            <option value="Small">Small</option>
            <option value="Medium">Medium</option>
            <option value="Large">Large</option>
            <option value="Extra Large">Extra Large</option>
          </select>

          <select
            value={priceFilter}
            onChange={(e) => {
              setPriceFilter(e.target.value as 'All' | 'low' | 'mid' | 'high');
              setPage(1);
            }}
            aria-label="Filter by price range"
            className="px-3 py-2.5 text-sm border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
          >
            <option value="All">All Price Ranges</option>
            <option value="low">Under ₹50 / day</option>
            <option value="mid">₹50 – ₹80 / day</option>
            <option value="high">₹90+ / day</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
            {(['All', 'Available', 'Occupied', 'Reserved', 'Maintenance'] as const).map(
              (st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => {
                    setStatusFilter(st);
                    setPage(1);
                  }}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    statusFilter === st
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {st}
                </button>
              )
            )}
          </div>

          <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
            <span className="tabular-nums">
              Showing {filtered.length} of {db.lockers.length} lockers
            </span>
            {(search ||
              locationFilter !== 'All' ||
              sizeFilter !== 'All' ||
              statusFilter !== 'All' ||
              priceFilter !== 'All') && (
              <button
                type="button"
                onClick={resetFilters}
                className="font-semibold text-[#2563EB] dark:text-blue-400 hover:underline"
              >
                Reset Filters
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Locker Grid */}
      {visible.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-12 text-center">
          <p className="font-display font-semibold text-base text-slate-900 dark:text-white">
            No lockers match your filters
          </p>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Adjust location, size, availability, or price filters to view more units.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-4 px-4 py-2 text-sm font-semibold text-white bg-[#2563EB] rounded-lg hover:bg-blue-700"
          >
            Clear All Filters
          </button>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {visible.map((locker) => {
            const isAvailable = locker.status === 'Available';
            return (
              <div
                key={locker.locker_id}
                className={`border rounded-xl p-5 flex flex-col justify-between transition-colors ${
                  isAvailable
                    ? 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-blue-300 dark:hover:border-blue-700'
                    : 'border-slate-200/80 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-900/40'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-bold text-lg text-[#0F172A] dark:text-white">
                      {locker.locker_number}
                    </span>
                    <StatusBadge status={locker.status} />
                  </div>
                  <p className="mt-1 text-xs font-mono text-slate-400 dark:text-slate-500">
                    {locker.locker_id}
                  </p>

                  <div className="mt-3 space-y-1.5 text-sm">
                    <p className="font-medium text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{locker.location}</span>
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Size:{' '}
                      <span className="font-medium text-slate-700 dark:text-slate-300">
                        {locker.size}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                  <div>
                    <p className="font-mono text-base font-bold text-[#0F172A] dark:text-white tabular-nums">
                      {formatCurrency(locker.price)}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      per day
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={!isAvailable}
                    onClick={() => onSelectLockerToBook(locker.locker_id)}
                    className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                      isAvailable
                        ? 'bg-[#2563EB] hover:bg-blue-700 text-white'
                        : 'bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    {isAvailable ? 'Book Locker' : locker.status}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-5 py-3">
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            Page {safePage} of {totalPages}
          </p>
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
  );
}
