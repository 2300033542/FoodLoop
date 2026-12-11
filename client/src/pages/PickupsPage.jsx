import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Lock, MapPin, Phone, Truck } from 'lucide-react';
import { api } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { formatDateTime, getApiErrorMessage } from '../utils/formatters.js';
import { EmptyState, LoadingSpinner } from '../components/LoadingSpinner.jsx';
import { StatusBadge } from '../components/StatusBadge.jsx';

export function PickupsPage() {
  const { user } = useAuth();
  const [deliveries, setDeliveries] = useState([]);
  const [volunteers, setVolunteers] = useState([]);
  const [selectedVolunteer, setSelectedVolunteer] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const requests = [api.get('/deliveries')];
      if (['ngo', 'donor', 'admin'].includes(user.role)) {
        requests.push(api.get('/deliveries/volunteers'));
      }
      const [delivRes, volRes] = await Promise.all(requests);
      setDeliveries(delivRes.data.data.deliveries);
      if (volRes) {
        setVolunteers(volRes.data.data.volunteers);
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load pickup assignments.'));
    } finally {
      setLoading(false);
    }
  }, [user.role]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleAccept = async (deliveryId) => {
    setError('');
    setFeedback('');
    try {
      await api.post(`/deliveries/${deliveryId}/accept`);
      setFeedback('Pickup accepted! Full pickup address and donor contact details are now visible.');
      await loadData();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not accept pickup.'));
    }
  };

  const handleAssign = async (deliveryId) => {
    const volunteerId = selectedVolunteer[deliveryId];
    if (!volunteerId) {
      setError('Please select a volunteer first.');
      return;
    }
    setError('');
    setFeedback('');
    try {
      await api.post(`/deliveries/${deliveryId}/assign`, { volunteerId });
      setFeedback('Volunteer assigned successfully.');
      await loadData();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not assign volunteer.'));
    }
  };

  const handleStatusUpdate = async (deliveryId, status) => {
    setError('');
    setFeedback('');
    try {
      await api.patch(`/deliveries/${deliveryId}/status`, { status });
      setFeedback(`Delivery status updated to ${status}.`);
      await loadData();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not update delivery status.'));
    }
  };

  const handleConfirm = async (deliveryId) => {
    setError('');
    setFeedback('');
    try {
      await api.post(`/deliveries/${deliveryId}/confirm`, {
        notes: 'Received and confirmed by NGO.',
      });
      setFeedback('Delivery confirmed! Donation lifecycle is now Completed.');
      await loadData();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not confirm delivery.'));
    }
  };

  if (loading) return <LoadingSpinner label="Loading pickups and deliveries..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Pickup & Delivery Management</h1>
        <p className="text-sm text-slate-600">
          Coordinate volunteer assignments, food collection, and NGO receipt confirmation.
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

      {deliveries.length === 0 ? (
        <EmptyState
          icon={Truck}
          title="No pickup tasks available"
          description="Approved NGO food requests appear here for volunteer pickup and delivery tracking."
        />
      ) : (
        <div className="space-y-4">
          {deliveries.map((d) => (
            <div key={d.id} className="card-surface p-6 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={d.status} />
                    <span className="text-xs text-slate-500">
                      Area: {d.donation?.pickupArea}
                    </span>
                  </div>
                  <Link
                    to={`/donations/${d.donation?.id}`}
                    className="mt-2 block text-lg font-bold text-slate-900 hover:text-[#15803D]"
                  >
                    {d.donation?.foodName || 'Food Donation'}
                  </Link>
                  <p className="text-xs text-slate-500">
                    {d.donation?.quantity} {d.donation?.quantityUnit} · Deadline:{' '}
                    {formatDateTime(d.donation?.collectionDeadline)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {user.role === 'volunteer' && d.status === 'AwaitingVolunteer' && (
                    <button type="button" onClick={() => handleAccept(d.id)} className="btn-primary">
                      <Truck className="h-4 w-4" /> Accept Pickup
                    </button>
                  )}

                  {['ngo', 'donor', 'admin'].includes(user.role) &&
                    d.status === 'AwaitingVolunteer' &&
                    volunteers.length > 0 && (
                      <div className="flex items-center gap-2">
                        <select
                          value={selectedVolunteer[d.id] || ''}
                          onChange={(e) =>
                            setSelectedVolunteer((prev) => ({ ...prev, [d.id]: e.target.value }))
                          }
                          className="input-field py-2 text-xs"
                        >
                          <option value="">Select volunteer...</option>
                          {volunteers.map((v) => (
                            <option key={v.id} value={v.id}>
                              {v.name} {v.city ? `(${v.city})` : ''}
                            </option>
                          ))}
                        </select>
                        <button type="button" onClick={() => handleAssign(d.id)} className="btn-secondary">
                          Assign
                        </button>
                      </div>
                    )}

                  {(user.role === 'volunteer' || user.role === 'admin') && d.status === 'Assigned' && (
                    <button
                      type="button"
                      onClick={() => handleStatusUpdate(d.id, 'Collected')}
                      className="btn-primary"
                    >
                      Mark Collected
                    </button>
                  )}

                  {(user.role === 'volunteer' || user.role === 'admin') && d.status === 'Collected' && (
                    <button
                      type="button"
                      onClick={() => handleStatusUpdate(d.id, 'Delivered')}
                      className="btn-primary"
                    >
                      Mark Delivered
                    </button>
                  )}

                  {(user.role === 'ngo' || user.role === 'admin') && d.status === 'Delivered' && (
                    <button type="button" onClick={() => handleConfirm(d.id)} className="btn-primary">
                      <CheckCircle2 className="h-4 w-4" /> Confirm Receipt
                    </button>
                  )}
                </div>
              </div>

              <div className="grid gap-4 rounded-xl border border-slate-100 bg-slate-50/70 p-4 text-xs text-slate-700 sm:grid-cols-2">
                <div>
                  <p className="font-semibold text-slate-900">Pickup Details</p>
                  {d.canSeeExactPickup ? (
                    <div className="mt-1 space-y-1">
                      <p className="flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-[#15803D]" /> {d.donation?.pickupAddress}
                      </p>
                      <p className="flex items-center gap-1.5">
                        <Phone className="h-3.5 w-3.5 text-slate-400" /> {d.donation?.contactName} ({d.donation?.contactPhone})
                      </p>
                    </div>
                  ) : (
                    <p className="mt-1 flex items-center gap-1.5 text-slate-500">
                      <Lock className="h-3.5 w-3.5" /> Exact address unlocked upon accepting assignment.
                    </p>
                  )}
                </div>

                <div>
                  <p className="font-semibold text-slate-900">Delivery & NGO Destination</p>
                  <p className="mt-1">
                    NGO: {d.ngo?.organizationName || d.ngo?.name} ({d.ngo?.city || 'Local'})
                  </p>
                  <p className="mt-0.5">
                    Volunteer: {d.volunteer ? d.volunteer.name : 'Unassigned'}
                  </p>
                  <p className="mt-0.5 text-slate-500">
                    {d.completedAt
                      ? `Completed: ${formatDateTime(d.completedAt)}`
                      : d.deliveredAt
                      ? `Delivered: ${formatDateTime(d.deliveredAt)}`
                      : d.collectedAt
                      ? `Collected: ${formatDateTime(d.collectedAt)}`
                      : d.assignedAt
                      ? `Assigned: ${formatDateTime(d.assignedAt)}`
                      : 'Waiting for volunteer'}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
