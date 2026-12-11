import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AlertTriangle, Clock, Edit, Flag, Lock, MapPin, Phone, ShieldAlert, Thermometer } from 'lucide-react';
import { api } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import {
  CATEGORY_LABELS,
  STORAGE_LABELS,
  formatDateTime,
  getApiErrorMessage,
  isExpiredDate,
} from '../utils/formatters.js';
import { LoadingSpinner } from '../components/LoadingSpinner.jsx';
import { StatusBadge } from '../components/StatusBadge.jsx';
import { PickupMap } from '../components/PickupMap.jsx';

export function DonationDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [donation, setDonation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [requestedQuantity, setRequestedQuantity] = useState('');
  const [requestMessage, setRequestMessage] = useState('');
  const [submittingRequest, setSubmittingRequest] = useState(false);

  const [cancelReason, setCancelReason] = useState('');
  const [showCancelBox, setShowCancelBox] = useState(false);

  const [reportReason, setReportReason] = useState('');
  const [reportDetails, setReportDetails] = useState('');
  const [showReportBox, setShowReportBox] = useState(false);

  const loadDonation = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/donations/${id}`);
      const d = res.data.data.donation;
      setDonation(d);
      setRequestedQuantity(String(d.quantity));
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load donation details.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDonation();
  }, [loadDonation]);

  const handleRequestSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    setSubmittingRequest(true);
    try {
      await api.post(`/donations/${id}/requests`, {
        requestedQuantity: Number(requestedQuantity),
        message: requestMessage,
      });
      setFeedback('Donation request submitted! The donor will review your request.');
      setRequestMessage('');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not submit request.'));
    } finally {
      setSubmittingRequest(false);
    }
  };

  const handleCancelDonation = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post(`/donations/${id}/cancel`, { reason: cancelReason });
      setShowCancelBox(false);
      await loadDonation();
      setFeedback('Donation cancelled successfully.');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not cancel donation.'));
    }
  };

  const handleReportSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post(`/donations/${id}/report`, {
        reason: reportReason,
        details: reportDetails,
      });
      setShowReportBox(false);
      setReportReason('');
      setReportDetails('');
      setFeedback('Report submitted to platform administrators.');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not submit report.'));
    }
  };

  if (loading) return <LoadingSpinner label="Loading donation details..." />;
  if (!donation) {
    return (
      <div className="card-surface p-8 text-center">
        <p className="text-rose-700">{error || 'Donation not found.'}</p>
        <button type="button" onClick={() => navigate('/donations')} className="btn-secondary mt-4">
          Back to Browse
        </button>
      </div>
    );
  }

  const isOwner = user && (donation.donor?.id === user.id || user.role === 'admin');
  const expired = donation.status === 'Expired' || isExpiredDate(donation.collectionDeadline);
  const canRequest = user?.role === 'ngo' && donation.status === 'Available' && !expired;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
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

      <div className="card-surface p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-[#15803D]">
                {CATEGORY_LABELS[donation.category] || donation.category}
              </span>
              <StatusBadge status={donation.status} />
            </div>
            <h1 className="mt-3 text-2xl font-extrabold text-slate-900 sm:text-3xl">{donation.foodName}</h1>
            <p className="mt-1 text-sm text-slate-500">
              Listed by {donation.donor?.organizationName || donation.donor?.name || 'Donor'} · {donation.pickupArea}
            </p>
          </div>

          {isOwner && (
            <div className="flex flex-wrap gap-2">
              {donation.status === 'Available' && (
                <Link to={`/donations/${donation.id}/edit`} className="btn-secondary">
                  <Edit className="h-4 w-4" /> Edit
                </Link>
              )}
              {['Available', 'Reserved', 'Assigned'].includes(donation.status) && (
                <button
                  type="button"
                  onClick={() => setShowCancelBox((v) => !v)}
                  className="btn-secondary text-rose-700 hover:bg-rose-50"
                >
                  Cancel Donation
                </button>
              )}
            </div>
          )}
        </div>

        {showCancelBox && (
          <form onSubmit={handleCancelDonation} className="mt-5 rounded-xl border border-rose-200 bg-rose-50/70 p-4 space-y-3">
            <label className="block text-sm font-semibold text-rose-900">Reason for cancellation</label>
            <input
              type="text"
              required
              minLength={3}
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              className="input-field"
              placeholder="e.g., Food spoiled or picked up locally"
            />
            <div className="flex gap-2">
              <button type="submit" className="btn-primary bg-rose-700 hover:bg-rose-800">
                Confirm Cancellation
              </button>
              <button type="button" onClick={() => setShowCancelBox(false)} className="btn-secondary">
                Keep Listing
              </button>
            </div>
          </form>
        )}

        {donation.imageUrl && (
          <img
            src={donation.imageUrl}
            alt={donation.foodName}
            className="mt-6 h-64 w-full rounded-2xl object-cover border border-slate-200"
          />
        )}

        <p className="mt-6 text-base leading-relaxed text-slate-700">{donation.description}</p>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <p className="text-xs font-semibold uppercase text-slate-500">Quantity</p>
            <p className="mt-1 text-lg font-bold text-slate-900">
              {donation.quantity} {donation.quantityUnit}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase text-slate-500">
              <Thermometer className="h-3.5 w-3.5" /> Storage (Donor-Declared)
            </p>
            <p className="mt-1 text-sm font-bold text-slate-900">
              {STORAGE_LABELS[donation.storageInfo] || donation.storageInfo}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase text-slate-500">
              <Clock className="h-3.5 w-3.5" /> Collection Deadline
            </p>
            <p className={`mt-1 text-sm font-bold ${expired ? 'text-rose-700' : 'text-slate-900'}`}>
              {formatDateTime(donation.collectionDeadline)}
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              Prepared: {formatDateTime(donation.preparationTime)}
            </p>
          </div>
        </div>

        <div className="mt-6 rounded-xl border border-slate-200 p-4">
          <h2 className="text-sm font-bold text-slate-900">Allergen Information (Donor-Declared)</h2>
          <p className="mt-1 text-sm text-slate-700">
            {donation.allergenStatus === 'known'
              ? `Known allergens: ${(donation.allergens || []).join(', ')}`
              : donation.allergenStatus === 'none_declared'
              ? 'Donor declared no common allergens.'
              : 'Allergen status: Unknown / Not verified by donor.'}
          </p>
        </div>

        <div className="mt-6 rounded-xl border border-slate-200 p-4">
          <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <MapPin className="h-4 w-4 text-[#15803D]" /> Pickup Details
          </h2>
          {donation.canViewPrivateDetails ? (
            <div className="mt-2 space-y-1 text-sm text-slate-700">
              <p>
                <strong>Address:</strong> {donation.pickupAddress}
              </p>
              {donation.pickupInstructions && (
                <p>
                  <strong>Instructions:</strong> {donation.pickupInstructions}
                </p>
              )}
              <p className="flex items-center gap-1.5">
                <Phone className="h-3.5 w-3.5 text-slate-400" />
                <strong>Contact:</strong> {donation.contactName} ({donation.contactPhone})
              </p>
            </div>
          ) : (
            <div className="mt-2 flex items-center gap-2 text-sm text-slate-600">
              <Lock className="h-4 w-4 text-slate-400" />
              <span>
                Exact address and donor phone number are protected and revealed only to the approved NGO, assigned volunteer, or donor. Public area: <strong>{donation.pickupArea}</strong>.
              </span>
            </div>
          )}

          {donation.coordinates?.lat && (
            <div className="mt-4">
              <PickupMap coordinates={donation.coordinates} areaLabel={donation.pickupArea} />
            </div>
          )}
        </div>

        <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-xs text-amber-950">
          <div className="flex items-start gap-2.5">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <p>{donation.safetyDisclaimer}</p>
          </div>
        </div>

        {canRequest && (
          <form onSubmit={handleRequestSubmit} className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50/50 p-5 space-y-4">
            <h2 className="text-base font-bold text-slate-900">Request This Food Donation</h2>
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label htmlFor="requestedQuantity" className="mb-1 block text-xs font-semibold text-slate-700">
                  Requested Quantity ({donation.quantityUnit})
                </label>
                <input
                  id="requestedQuantity"
                  type="number"
                  step="0.1"
                  min="0.1"
                  max={donation.quantity}
                  required
                  value={requestedQuantity}
                  onChange={(e) => setRequestedQuantity(e.target.value)}
                  className="input-field"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="requestMessage" className="mb-1 block text-xs font-semibold text-slate-700">
                  Note for Donor
                </label>
                <input
                  id="requestMessage"
                  type="text"
                  value={requestMessage}
                  onChange={(e) => setRequestMessage(e.target.value)}
                  className="input-field"
                  placeholder="Expected pickup window or vehicle info..."
                />
              </div>
            </div>
            <button type="submit" disabled={submittingRequest} className="btn-primary">
              {submittingRequest ? 'Submitting Request...' : 'Submit NGO Request'}
            </button>
          </form>
        )}

        {expired && donation.status === 'Available' && (
          <div className="mt-6 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
            <AlertTriangle className="h-4 w-4" />
            This donation has passed its collection deadline and cannot accept new requests.
          </div>
        )}

        {user && (
          <div className="mt-6 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => setShowReportBox((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-rose-700"
            >
              <Flag className="h-3.5 w-3.5" /> Report an issue with this listing
            </button>

            {showReportBox && (
              <form onSubmit={handleReportSubmit} className="mt-3 space-y-3 rounded-xl border border-slate-200 p-4">
                <input
                  type="text"
                  required
                  minLength={3}
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="input-field"
                  placeholder="Reason (e.g., Incorrect deadline or misleading details)"
                />
                <textarea
                  rows={2}
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  className="input-field"
                  placeholder="Additional context for administrators..."
                />
                <button type="submit" className="btn-secondary">
                  Submit Report
                </button>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
