import { useCallback, useEffect, useState } from 'react';
import { api } from '../services/api.js';
import { formatDateTime, getApiErrorMessage } from '../utils/formatters.js';
import { LoadingSpinner } from '../components/LoadingSpinner.jsx';
import { StatusBadge } from '../components/StatusBadge.jsx';

export function AdminDashboardPage() {
  const [overview, setOverview] = useState(null);
  const [users, setUsers] = useState([]);
  const [reportedDonations, setReportedDonations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const loadAdmin = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [ovRes, usersRes, repRes] = await Promise.all([
        api.get('/admin/overview'),
        api.get('/admin/users'),
        api.get('/admin/reports'),
      ]);
      setOverview(ovRes.data.data);
      setUsers(usersRes.data.data.users);
      setReportedDonations(repRes.data.data.donations);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load administration console.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAdmin();
  }, [loadAdmin]);

  const handleToggleUser = async (userItem) => {
    setError('');
    setFeedback('');
    try {
      await api.patch(`/admin/users/${userItem.id}`, { isActive: !userItem.isActive });
      setFeedback(`Updated status for ${userItem.email}.`);
      await loadAdmin();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not update user.'));
    }
  };

  const handleReviewReport = async (donationId, reportId, status) => {
    setError('');
    try {
      await api.patch(`/admin/reports/${donationId}/${reportId}`, { status });
      await loadAdmin();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not update report status.'));
    }
  };

  if (loading) return <LoadingSpinner label="Loading administration console..." />;

  const stats = overview?.stats || {};

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Administrator Console</h1>
        <p className="text-sm text-slate-600">Manage users, review reported listings, and inspect platform audit logs.</p>
      </div>

      {feedback && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          {feedback}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {[
          { label: 'Total Users', value: stats.totalUsers ?? 0 },
          { label: 'Total Donations', value: stats.totalDonations ?? 0 },
          { label: 'Total Requests', value: stats.totalRequests ?? 0 },
          { label: 'Total Deliveries', value: stats.totalDeliveries ?? 0 },
          { label: 'Open Reports', value: stats.reportedDonationsCount ?? 0 },
        ].map((item) => (
          <div key={item.label} className="card-surface p-4">
            <p className="text-xs font-semibold uppercase text-slate-500">{item.label}</p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900">{item.value}</p>
          </div>
        ))}
      </div>

      <div className="card-surface p-6">
        <h2 className="mb-4 text-lg font-bold text-slate-900">User Accounts</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <th className="py-2 pr-4">Name</th>
                <th className="py-2 pr-4">Email</th>
                <th className="py-2 pr-4">Role</th>
                <th className="py-2 pr-4">Status</th>
                <th className="py-2">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="py-2.5 pr-4 font-medium text-slate-900">{u.name}</td>
                  <td className="py-2.5 pr-4 text-slate-600">{u.email}</td>
                  <td className="py-2.5 pr-4 uppercase text-xs font-semibold text-[#15803D]">{u.role}</td>
                  <td className="py-2.5 pr-4">
                    <StatusBadge status={u.isActive ? 'Available' : 'Cancelled'} />
                  </td>
                  <td className="py-2.5">
                    <button
                      type="button"
                      onClick={() => handleToggleUser(u)}
                      className="btn-secondary py-1 text-xs"
                    >
                      {u.isActive ? 'Deactivate' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card-surface p-6">
        <h2 className="mb-4 text-lg font-bold text-slate-900">Reported Listings</h2>
        {reportedDonations.length === 0 ? (
          <p className="text-sm text-slate-500">No reported donations to review.</p>
        ) : (
          <div className="space-y-3">
            {reportedDonations.map((d) => (
              <div key={d._id} className="rounded-xl border border-slate-200 p-4 space-y-2">
                <p className="font-bold text-slate-900">{d.foodName}</p>
                {d.reports.map((rep) => (
                  <div key={rep._id} className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span>
                      <strong>{rep.reason}</strong> — {rep.details || 'No details'} ({rep.status})
                    </span>
                    {rep.status === 'Open' && (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleReviewReport(d._id, rep._id, 'Reviewed')}
                          className="btn-secondary py-1 text-xs"
                        >
                          Mark Reviewed
                        </button>
                        <button
                          type="button"
                          onClick={() => handleReviewReport(d._id, rep._id, 'Dismissed')}
                          className="btn-secondary py-1 text-xs"
                        >
                          Dismiss
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="card-surface p-6">
        <h2 className="mb-4 text-lg font-bold text-slate-900">Recent Platform Activity Logs</h2>
        <div className="space-y-2 text-xs text-slate-600">
          {(overview?.recentActivity || []).map((log) => (
            <div key={log._id} className="flex flex-wrap justify-between gap-2 border-b border-slate-100 pb-2">
              <span>
                <strong className="text-slate-900">{log.action}</strong> · {log.entityType} · by{' '}
                {log.actor?.email || log.actorRole}
              </span>
              <span className="text-slate-400">{formatDateTime(log.createdAt)}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
