export const CATEGORY_LABELS = {
  cooked_meals: 'Cooked Meals',
  fresh_produce: 'Fresh Produce',
  bakery: 'Bakery & Bread',
  packaged_food: 'Packaged Food',
  dairy: 'Dairy Products',
  beverages: 'Beverages',
  other: 'Other',
};

export const STORAGE_LABELS = {
  room_temp: 'Room Temperature',
  refrigerated: 'Refrigerated (Chilled)',
  frozen: 'Frozen',
  hot_hold: 'Hot-Held',
};

export const STATUS_COLORS = {
  Available: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Reserved: 'bg-amber-50 text-amber-800 border-amber-200',
  Assigned: 'bg-sky-50 text-sky-800 border-sky-200',
  Collected: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  Delivered: 'bg-teal-50 text-teal-800 border-teal-200',
  Completed: 'bg-green-100 text-green-900 border-green-300',
  Cancelled: 'bg-slate-100 text-slate-700 border-slate-300',
  Expired: 'bg-rose-50 text-rose-800 border-rose-200',
  Pending: 'bg-amber-50 text-amber-800 border-amber-200',
  Approved: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Rejected: 'bg-rose-50 text-rose-800 border-rose-200',
  AwaitingVolunteer: 'bg-amber-50 text-amber-800 border-amber-200',
};

export function formatDateTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

export function isExpiredDate(value) {
  if (!value) return false;
  return new Date(value).getTime() <= Date.now();
}

export function getApiErrorMessage(err, fallback = 'Something went wrong. Please try again.') {
  const data = err?.response?.data;
  if (data?.error?.details?.length) {
    return data.error.details.map((d) => d.message).join(' ');
  }
  return data?.error?.message || err?.message || fallback;
}
