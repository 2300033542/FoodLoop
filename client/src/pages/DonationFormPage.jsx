import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { PackagePlus, Save } from 'lucide-react';
import { api } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { CATEGORY_LABELS, STORAGE_LABELS, getApiErrorMessage } from '../utils/formatters.js';
import { LoadingSpinner } from '../components/LoadingSpinner.jsx';

function toLocalInputValue(date) {
  const d = new Date(date);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function DonationFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { user } = useAuth();

  const now = Date.now();
  const [form, setForm] = useState({
    foodName: '',
    category: 'cooked_meals',
    description: '',
    quantity: '10',
    quantityUnit: 'portions',
    preparationTime: toLocalInputValue(now - 60 * 60 * 1000),
    collectionDeadline: toLocalInputValue(now + 4 * 60 * 60 * 1000),
    pickupArea: user?.city || '',
    pickupAddress: user?.address || '',
    pickupInstructions: '',
    lat: '',
    lng: '',
    storageInfo: 'refrigerated',
    allergenStatus: 'unknown',
    allergensText: '',
    contactName: user?.name || '',
    contactPhone: user?.phone || '',
    imageUrl: '',
    safetyDeclarationAccepted: false,
  });

  const [loading, setLoading] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isEdit) return;
    async function loadExisting() {
      try {
        const res = await api.get(`/donations/${id}`);
        const d = res.data.data.donation;
        setForm({
          foodName: d.foodName,
          category: d.category,
          description: d.description,
          quantity: String(d.quantity),
          quantityUnit: d.quantityUnit,
          preparationTime: toLocalInputValue(d.preparationTime),
          collectionDeadline: toLocalInputValue(d.collectionDeadline),
          pickupArea: d.pickupArea,
          pickupAddress: d.pickupAddress || '',
          pickupInstructions: d.pickupInstructions || '',
          lat: d.coordinates?.lat !== undefined ? String(d.coordinates.lat) : '',
          lng: d.coordinates?.lng !== undefined ? String(d.coordinates.lng) : '',
          storageInfo: d.storageInfo,
          allergenStatus: d.allergenStatus,
          allergensText: (d.allergens || []).join(', '),
          contactName: d.contactName || '',
          contactPhone: d.contactPhone || '',
          imageUrl: d.imageUrl || '',
          safetyDeclarationAccepted: true,
        });
      } catch (err) {
        setError(getApiErrorMessage(err, 'Unable to load donation for editing.'));
      } finally {
        setLoading(false);
      }
    }
    loadExisting();
  }, [id, isEdit]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    const payload = {
      foodName: form.foodName,
      category: form.category,
      description: form.description,
      quantity: Number(form.quantity),
      quantityUnit: form.quantityUnit,
      preparationTime: new Date(form.preparationTime).toISOString(),
      collectionDeadline: new Date(form.collectionDeadline).toISOString(),
      pickupArea: form.pickupArea,
      pickupAddress: form.pickupAddress,
      pickupInstructions: form.pickupInstructions,
      storageInfo: form.storageInfo,
      allergenStatus: form.allergenStatus,
      allergens:
        form.allergenStatus === 'known'
          ? form.allergensText
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean)
          : [],
      contactName: form.contactName,
      contactPhone: form.contactPhone,
      imageUrl: form.imageUrl,
    };

    if (form.lat !== '' && form.lng !== '') {
      payload.coordinates = { lat: Number(form.lat), lng: Number(form.lng) };
    }

    if (!isEdit) {
      payload.safetyDeclarationAccepted = form.safetyDeclarationAccepted;
    }

    try {
      const res = isEdit
        ? await api.patch(`/donations/${id}`, payload)
        : await api.post('/donations', payload);
      navigate(`/donations/${res.data.data.donation.id}`);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not save donation.'));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <LoadingSpinner label="Loading donation editor..." />;
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div className="card-surface p-6 sm:p-8">
        <h1 className="text-2xl font-bold text-slate-900">
          {isEdit ? 'Edit Food Donation' : 'Create Food Donation Listing'}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Provide accurate food details, collection deadlines, storage conditions, and allergen information.
        </p>

        {error && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="foodName" className="mb-1.5 block text-sm font-medium text-slate-700">
                Food Name *
              </label>
              <input
                id="foodName"
                name="foodName"
                required
                value={form.foodName}
                onChange={handleChange}
                className="input-field"
                placeholder="Vegetable Pulao Trays"
              />
            </div>

            <div>
              <label htmlFor="category" className="mb-1.5 block text-sm font-medium text-slate-700">
                Food Category *
              </label>
              <select
                id="category"
                name="category"
                value={form.category}
                onChange={handleChange}
                className="input-field"
              >
                {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="description" className="mb-1.5 block text-sm font-medium text-slate-700">
              Description *
            </label>
            <textarea
              id="description"
              name="description"
              required
              rows={3}
              value={form.description}
              onChange={handleChange}
              className="input-field"
              placeholder="Describe ingredients, packaging, and serving notes..."
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="quantity" className="mb-1.5 block text-sm font-medium text-slate-700">
                Quantity *
              </label>
              <input
                id="quantity"
                name="quantity"
                type="number"
                step="0.1"
                min="0.1"
                required
                value={form.quantity}
                onChange={handleChange}
                className="input-field"
              />
            </div>

            <div>
              <label htmlFor="quantityUnit" className="mb-1.5 block text-sm font-medium text-slate-700">
                Unit *
              </label>
              <select
                id="quantityUnit"
                name="quantityUnit"
                value={form.quantityUnit}
                onChange={handleChange}
                className="input-field"
              >
                <option value="portions">Portions</option>
                <option value="kg">Kilograms (kg)</option>
                <option value="boxes">Boxes</option>
                <option value="packs">Packs</option>
                <option value="liters">Liters</option>
              </select>
            </div>

            <div>
              <label htmlFor="storageInfo" className="mb-1.5 block text-sm font-medium text-slate-700">
                Storage Condition *
              </label>
              <select
                id="storageInfo"
                name="storageInfo"
                value={form.storageInfo}
                onChange={handleChange}
                className="input-field"
              >
                {Object.entries(STORAGE_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="preparationTime" className="mb-1.5 block text-sm font-medium text-slate-700">
                Preparation Time *
              </label>
              <input
                id="preparationTime"
                name="preparationTime"
                type="datetime-local"
                required
                value={form.preparationTime}
                onChange={handleChange}
                className="input-field"
              />
            </div>

            <div>
              <label htmlFor="collectionDeadline" className="mb-1.5 block text-sm font-medium text-slate-700">
                Collection Deadline *
              </label>
              <input
                id="collectionDeadline"
                name="collectionDeadline"
                type="datetime-local"
                required
                value={form.collectionDeadline}
                onChange={handleChange}
                className="input-field"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="allergenStatus" className="mb-1.5 block text-sm font-medium text-slate-700">
                Allergen Declaration *
              </label>
              <select
                id="allergenStatus"
                name="allergenStatus"
                value={form.allergenStatus}
                onChange={handleChange}
                className="input-field"
              >
                <option value="unknown">Unknown / Not Verified</option>
                <option value="none_declared">No Common Allergens Declared</option>
                <option value="known">Known Allergens Present</option>
              </select>
            </div>

            {form.allergenStatus === 'known' && (
              <div>
                <label htmlFor="allergensText" className="mb-1.5 block text-sm font-medium text-slate-700">
                  List Allergens (comma-separated) *
                </label>
                <input
                  id="allergensText"
                  name="allergensText"
                  required
                  value={form.allergensText}
                  onChange={handleChange}
                  className="input-field"
                  placeholder="Peanuts, Dairy, Gluten"
                />
              </div>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="pickupArea" className="mb-1.5 block text-sm font-medium text-slate-700">
                Public Area / Neighborhood *
              </label>
              <input
                id="pickupArea"
                name="pickupArea"
                required
                value={form.pickupArea}
                onChange={handleChange}
                className="input-field"
                placeholder="Jubilee Hills, Hyderabad"
              />
            </div>
            <div>
              <label htmlFor="pickupAddress" className="mb-1.5 block text-sm font-medium text-slate-700">
                Exact Pickup Address * (Private until approved)
              </label>
              <input
                id="pickupAddress"
                name="pickupAddress"
                required
                value={form.pickupAddress}
                onChange={handleChange}
                className="input-field"
                placeholder="Building, Street, Gate details"
              />
            </div>
          </div>

          <div>
            <label htmlFor="pickupInstructions" className="mb-1.5 block text-sm font-medium text-slate-700">
              Pickup Instructions
            </label>
            <input
              id="pickupInstructions"
              name="pickupInstructions"
              value={form.pickupInstructions}
              onChange={handleChange}
              className="input-field"
              placeholder="Ring service bell at back entrance"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="contactName" className="mb-1.5 block text-sm font-medium text-slate-700">
                Contact Person Name *
              </label>
              <input
                id="contactName"
                name="contactName"
                required
                value={form.contactName}
                onChange={handleChange}
                className="input-field"
              />
            </div>
            <div>
              <label htmlFor="contactPhone" className="mb-1.5 block text-sm font-medium text-slate-700">
                Contact Phone * (Private until approved)
              </label>
              <input
                id="contactPhone"
                name="contactPhone"
                required
                value={form.contactPhone}
                onChange={handleChange}
                className="input-field"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-1">
              <label htmlFor="lat" className="mb-1.5 block text-sm font-medium text-slate-700">
                Optional Latitude
              </label>
              <input
                id="lat"
                name="lat"
                type="number"
                step="any"
                value={form.lat}
                onChange={handleChange}
                className="input-field"
                placeholder="17.4326"
              />
            </div>
            <div className="sm:col-span-1">
              <label htmlFor="lng" className="mb-1.5 block text-sm font-medium text-slate-700">
                Optional Longitude
              </label>
              <input
                id="lng"
                name="lng"
                type="number"
                step="any"
                value={form.lng}
                onChange={handleChange}
                className="input-field"
                placeholder="78.4071"
              />
            </div>
            <div className="sm:col-span-1">
              <label htmlFor="imageUrl" className="mb-1.5 block text-sm font-medium text-slate-700">
                Optional Image URL
              </label>
              <input
                id="imageUrl"
                name="imageUrl"
                value={form.imageUrl}
                onChange={handleChange}
                className="input-field"
                placeholder="https://..."
              />
            </div>
          </div>

          {!isEdit && (
            <label className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-sm text-slate-800">
              <input
                type="checkbox"
                name="safetyDeclarationAccepted"
                checked={form.safetyDeclarationAccepted}
                onChange={handleChange}
                required
                className="mt-1 h-4 w-4 rounded border-slate-300 text-[#15803D] focus:ring-[#15803D]"
              />
              <span>
                <strong>Donor Food Safety Declaration:</strong> I declare that the preparation time, storage condition, allergen information, and collection deadline entered above are accurate to the best of my knowledge, and I understand FoodLoop does not inspect or certify food safety.
              </span>
            </label>
          )}

          <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
            {isEdit ? <Save className="h-4 w-4" /> : <PackagePlus className="h-4 w-4" />}
            {submitting ? 'Saving...' : isEdit ? 'Save Changes' : 'Publish Food Donation'}
          </button>
        </form>
      </div>
    </div>
  );
}
