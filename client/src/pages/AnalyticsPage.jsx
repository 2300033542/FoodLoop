import { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api } from '../services/api.js';
import { CATEGORY_LABELS } from '../utils/formatters.js';
import { LoadingSpinner } from '../components/LoadingSpinner.jsx';

const CHART_COLORS = ['#15803D', '#22C55E', '#0EA5E9', '#F59E0B', '#6366F1', '#EC4899', '#64748B'];

export function AnalyticsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const res = await api.get('/analytics');
        setData(res.data.data);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) return <LoadingSpinner label="Calculating database metrics..." />;

  const s = data?.summary || {};
  const categoryData = (data?.categoryDistribution || []).map((c) => ({
    name: CATEGORY_LABELS[c.category] || c.category,
    count: c.count,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Impact & Operations Analytics</h1>
        <p className="text-sm text-slate-600">
          Real-time metrics aggregated directly from FoodLoop database records (no estimated or synthetic environmental multipliers).
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Total Donations', value: s.totalDonations ?? 0 },
          { label: 'Available Listings', value: s.availableDonations ?? 0 },
          { label: 'Reserved / In Transit', value: s.reservedDonations ?? 0 },
          { label: 'Completed Donations', value: s.completedDonations ?? 0 },
          { label: 'Expired Donations', value: s.expiredDonations ?? 0 },
          { label: 'Pending NGO Requests', value: s.pendingRequests ?? 0 },
          { label: 'Completed Pickups', value: s.completedPickups ?? 0 },
          { label: 'Cancelled Donations', value: s.cancelledDonations ?? 0 },
        ].map((card) => (
          <div key={card.label} className="card-surface p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{card.label}</p>
            <p className="mt-2 text-3xl font-extrabold text-slate-900">{card.value}</p>
          </div>
        ))}
      </div>

      <div className="card-surface p-6">
        <h2 className="text-lg font-bold text-slate-900">Completed Food Distributed by Compatible Unit</h2>
        <p className="mt-1 text-xs text-slate-500">
          Quantities are grouped strictly by unit (e.g., kg, portions, packs) so incompatible measurements are never summed together.
        </p>
        {data?.quantityDistributedByUnit?.length ? (
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {data.quantityDistributedByUnit.map((item) => (
              <div key={item.unit} className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
                <p className="text-xs font-semibold uppercase text-[#15803D]">{item.unit}</p>
                <p className="mt-1 text-2xl font-extrabold text-slate-900">{item.totalQuantity}</p>
                <p className="text-xs text-slate-600">{item.donationsCount} completed donation(s)</p>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-4 text-sm text-slate-500">No completed donations recorded yet.</p>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card-surface p-6">
          <h2 className="mb-4 text-lg font-bold text-slate-900">Donation Activity Trends</h2>
          {data?.donationTrends?.length ? (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.donationTrends}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="created" name="Created" fill="#15803D" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="completed" name="Completed" fill="#22C55E" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="text-sm text-slate-500">No trend records available yet.</p>
          )}
        </div>

        <div className="card-surface p-6">
          <h2 className="mb-4 text-lg font-bold text-slate-900">Food Category Distribution</h2>
          {categoryData.length ? (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryData}
                    dataKey="count"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={95}
                    label
                  >
                    {categoryData.map((entry, idx) => (
                      <Cell key={entry.name} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="text-sm text-slate-500">No category records available yet.</p>
          )}
        </div>
      </div>
    </div>
  );
}
