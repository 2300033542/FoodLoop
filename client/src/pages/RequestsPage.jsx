import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, ClipboardList, X } from 'lucide-react';
import { api } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { formatDateTime, getApiErrorMessage } from '../utils/formatters.js';
import { EmptyState, LoadingSpinner } from '../components/LoadingSpinner.jsx';
import { StatusBadge } from '../components/StatusBadge.jsx';

export function RequestsPage() {
  const { user } = useAuth();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const loadRequests = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/requests');
      setRequests(res.data.data.requests);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load requests.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  const handleApprove = async (requestId) => {
    setError('');
    setFeedback('');
    try {
      await api.post(`/requests/${requestId}/approve`);
      setFeedback('Request approved! Donation is now Reserved and awaiting volunteer pickup.');
      await loadRequests();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not approve request.'));
    }
  };

  const handleReject = async (requestId) => {
    setError('');
    setFeedback('');
    try {
      await api.post(`/requests/${requestId}/reject`, {
        rejectionReason: 'Declined by donor.',
      });
      setFeedback('Request declined.');
      await loadRequests();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not reject request.'));
    }
  };

  if (loading) return <LoadingSpinner label="Loading donation requests..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          {user.role === 'donor' ? 'Incoming NGO Requests' : 'Food Donation Requests'}
        </h1>
        <p className="text-sm text-slate-600">
          {user.role === 'donor'
            ? 'Approve one NGO request per donation to atomically reserve the listing.'
            : 'Track the status of your requested surplus food listings.'}
        </p>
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

      {requests.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No requests found"
          description={
            user.role === 'ngo'
              ? 'Browse available food listings to submit a donation request.'
              : 'When NGOs request your food listings, they will appear here.'
          }
          action={
            user.role === 'ngo' ? (
              <Link to="/donations" className="btn-primary">
                Browse Food
              </Link>
            ) : null
          }
        />
      ) : (
        <div className="space-y-4">
          {requests.map((req) => (
            <div key={req._id} className="card-surface flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={req.status} />
                  {req.donation?.status && (
                    <span className="text-xs text-slate-500">
                      Listing status: <strong>{req.donation.status}</strong>
                    </span>
                  )}
                </div>
                <Link
                  to={`/donations/${req.donation?._id}`}
                  className="block text-lg font-bold text-slate-900 hover:text-[#15803D]"
                >
                  {req.donation?.foodName || 'Donation'}
                </Link>
                <p className="text-sm text-slate-600">
                  Requested: <strong>{req.requestedQuantity} {req.donation?.quantityUnit}</strong> · NGO:{' '}
                  {req.ngo?.organizationName || req.ngo?.name}
                </p>
                {req.message && <p className="text-xs text-slate-500">Note: &ldquo;{req.message}&rdquo;</p>}
                {req.rejectionReason && req.status === 'Rejected' && (
                  <p className="text-xs text-rose-700">Reason: {req.rejectionReason}</p>
                )}
                <p className="text-xs text-slate-400">Submitted {formatDateTime(req.createdAt)}</p>
              </div>

              {(user.role === 'donor' || user.role === 'admin') && req.status === 'Pending' && (
                <div className="flex gap-2">
                  <button type="button" onClick={() => handleApprove(req._id)} className="btn-primary">
                    <Check className="h-4 w-4" /> Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => handleReject(req._id)}
                    className="btn-secondary text-rose-700 hover:bg-rose-50"
                  >
                    <X className="h-4 w-4" /> Reject
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
