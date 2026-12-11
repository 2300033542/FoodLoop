import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, MapPin, Search, Utensils } from 'lucide-react';
import { api } from '../services/api.js';
import { CATEGORY_LABELS, formatDateTime, isExpiredDate } from '../utils/formatters.js';
import { EmptyState, LoadingSpinner } from '../components/LoadingSpinner.jsx';
import { StatusBadge } from '../components/StatusBadge.jsx';

export function DonationsListPage() {
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [availability, setAvailability] = useState('available');
  const [sortBy, setSortBy] = useState('deadline');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDonations = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/donations', {
        params: { search, category, availability, sortBy, page, limit: 9 },
      });
      setItems(res.data.data.items);
      setPagination(res.data.data.pagination);
    } catch {
      setError('Unable to load donations right now.');
    } finally {
      setLoading(false);
    }
  }, [search, category, availability, sortBy, page]);

  useEffect(() => {
    loadDonations();
  }, [loadDonations]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    loadDonations();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Browse Food Donations</h1>
          <p className="text-sm text-slate-600">
            Explore surplus food listings declared by community donors. Filter by category, status, or collection deadline.
          </p>
        </div>
        <span className="text-xs font-medium text-slate-500">
          Showing {items.length} of {pagination.total} listings
        </span>
      </div>

      <form onSubmit={handleSearchSubmit} className="card-surface grid gap-3 p-4 md:grid-cols-5">
        <div className="relative md:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by food name or pickup area..."
            className="input-field pl-9"
          />
        </div>

        <select
          value={category}
          onChange={(e) => {
            setCategory(e.target.value);
            setPage(1);
          }}
          className="input-field"
          aria-label="Filter by category"
        >
          <option value="all">All Categories</option>
          {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>

        <select
          value={availability}
          onChange={(e) => {
            setAvailability(e.target.value);
            setPage(1);
          }}
          className="input-field"
          aria-label="Filter by availability"
        >
          <option value="available">Available Now</option>
          <option value="all">All Statuses</option>
          <option value="reserved">Reserved / In Transit</option>
          <option value="completed">Completed</option>
          <option value="expired">Expired</option>
        </select>

        <select
          value={sortBy}
          onChange={(e) => {
            setSortBy(e.target.value);
            setPage(1);
          }}
          className="input-field"
          aria-label="Sort donations"
        >
          <option value="deadline">Soonest Deadline</option>
          <option value="newest">Newest First</option>
          <option value="oldest">Oldest First</option>
        </select>
      </form>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Searching food listings..." />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Utensils}
          title="No donations match your filters"
          description="Try clearing your search term or switching the availability filter to view past or reserved listings."
          action={
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setCategory('all');
                setAvailability('all');
                setPage(1);
              }}
              className="btn-secondary"
            >
              Reset Filters
            </button>
          }
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((donation) => {
            const deadlinePassed = donation.status === 'Expired' || isExpiredDate(donation.collectionDeadline);
            return (
              <Link
                key={donation.id}
                to={`/donations/${donation.id}`}
                className="card-surface group flex flex-col justify-between p-5 transition hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-[#15803D]">
                      {CATEGORY_LABELS[donation.category] || donation.category}
                    </span>
                    <StatusBadge status={donation.status} />
                  </div>

                  <h2 className="mt-3 text-lg font-bold text-slate-900 group-hover:text-[#15803D]">
                    {donation.foodName}
                  </h2>
                  <p className="mt-1 line-clamp-2 text-sm text-slate-600">{donation.description}</p>

                  <div className="mt-4 space-y-1.5 text-xs text-slate-600">
                    <p className="font-semibold text-slate-800">
                      Quantity: {donation.quantity} {donation.quantityUnit}
                    </p>
                    <p className="flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-slate-400" />
                      {donation.pickupArea}
                    </p>
                    <p className={`flex items-center gap-1.5 ${deadlinePassed ? 'font-semibold text-rose-700' : ''}`}>
                      <Clock className="h-3.5 w-3.5" />
                      Deadline: {formatDateTime(donation.collectionDeadline)}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                  <span className="text-slate-500">
                    Donor: {donation.donor?.organizationName || donation.donor?.name || 'Community Donor'}
                  </span>
                  <span className="font-semibold text-[#15803D]">View details →</span>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="btn-secondary"
          >
            Previous
          </button>
          <span className="text-sm font-medium text-slate-600">
            Page {pagination.page} of {pagination.totalPages}
          </span>
          <button
            type="button"
            disabled={page >= pagination.totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="btn-secondary"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
