import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardList, PackagePlus } from 'lucide-react';
import { api } from '../services/api.js';
import { CATEGORY_LABELS, formatDateTime } from '../utils/formatters.js';
import { EmptyState, LoadingSpinner } from '../components/LoadingSpinner.jsx';
import { StatusBadge } from '../components/StatusBadge.jsx';

export function MyDonationsPage() {
  const [donations, setDonations] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const res = await api.get('/donations/mine');
        setDonations(res.data.data.donations);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) return <LoadingSpinner label="Loading your donations..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Food Donations</h1>
          <p className="text-sm text-slate-600">Track statuses, update eligible listings, and monitor pickup deadlines.</p>
        </div>
        <Link to="/donations/new" className="btn-primary">
          <PackagePlus className="h-4 w-4" /> New Donation
        </Link>
      </div>

      {donations.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="You haven't posted any food donations yet"
          description="Create your first listing to connect surplus food with local NGOs and volunteers."
          action={
            <Link to="/donations/new" className="btn-primary">
              Create First Listing
            </Link>
          }
        />
      ) : (
        <div className="space-y-3">
          {donations.map((d) => (
            <div key={d.id} className="card-surface flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={d.status} />
                  <span className="text-xs font-medium text-slate-500">
                    {CATEGORY_LABELS[d.category] || d.category}
                  </span>
                </div>
                <Link to={`/donations/${d.id}`} className="mt-2 block text-lg font-bold text-slate-900 hover:text-[#15803D]">
                  {d.foodName}
                </Link>
                <p className="text-xs text-slate-500">
                  {d.quantity} {d.quantityUnit} · Deadline: {formatDateTime(d.collectionDeadline)}
                </p>
              </div>
              <div className="flex gap-2">
                <Link to={`/donations/${d.id}`} className="btn-secondary">
                  View
                </Link>
                {d.status === 'Available' && (
                  <Link to={`/donations/${d.id}/edit`} className="btn-secondary">
                    Edit
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
