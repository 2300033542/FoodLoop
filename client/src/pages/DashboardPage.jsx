import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BarChart3, Bell, ClipboardList, PackagePlus, ShieldCheck, Truck, Utensils } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../services/api.js';
import { LoadingSpinner } from '../components/LoadingSpinner.jsx';
import { StatusBadge } from '../components/StatusBadge.jsx';
import { formatDateTime } from '../utils/formatters.js';

export function DashboardPage() {
  const { user, unreadCount } = useAuth();
  const [analytics, setAnalytics] = useState(null);
  const [recentItems, setRecentItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function loadDashboard() {
      try {
        const [analyticsRes, itemsRes] = await Promise.all([
          api.get(`/analytics${user.role === 'donor' ? '?scope=mine' : ''}`),
          user.role === 'donor'
            ? api.get('/donations/mine')
            : user.role === 'volunteer'
            ? api.get('/deliveries')
            : api.get('/donations?limit=5'),
        ]);
        if (!active) return;
        setAnalytics(analyticsRes.data.data);
        const list =
          itemsRes.data.data.donations ||
          itemsRes.data.data.deliveries ||
          itemsRes.data.data.items ||
          [];
        setRecentItems(list.slice(0, 5));
      } catch {
        // Keep dashboard resilient
      } finally {
        if (active) setLoading(false);
      }
    }
    loadDashboard();
    return () => {
      active = false;
    };
  }, [user.role]);

  if (loading) {
    return <LoadingSpinner label="Loading your workspace..." />;
  }

  const summary = analytics?.summary || {};

  const quickActions = {
    donor: [
      { to: '/donations/new', label: 'Post New Food Donation', icon: PackagePlus, primary: true },
      { to: '/my-donations', label: 'Manage My Donations', icon: ClipboardList },
      { to: '/requests', label: 'Review NGO Requests', icon: Utensils },
    ],
    ngo: [
      { to: '/donations', label: 'Browse Available Donations', icon: Utensils, primary: true },
      { to: '/requests', label: 'Track My Requests', icon: ClipboardList },
      { to: '/pickups', label: 'Confirm Deliveries', icon: Truck },
    ],
    volunteer: [
      { to: '/pickups', label: 'View Pickup Assignments', icon: Truck, primary: true },
      { to: '/donations', label: 'Browse Listings', icon: Utensils },
      { to: '/notifications', label: 'Check Alerts', icon: Bell },
    ],
    admin: [
      { to: '/admin', label: 'Open Admin Console', icon: ShieldCheck, primary: true },
      { to: '/analytics', label: 'Platform Analytics', icon: BarChart3 },
      { to: '/donations', label: 'Inspect All Donations', icon: Utensils },
    ],
  }[user.role] || [];

  return (
    <div className="space-y-6">
      <div className="card-surface flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-center">
        <div>
          <span className="inline-block rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-[#15803D]">
            {user.role} workspace
          </span>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">Welcome back, {user.name}</h1>
          <p className="text-sm text-slate-600">
            {user.organizationName ? `${user.organizationName} · ` : ''}
            {user.city || 'FoodLoop Community Network'}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {quickActions.map((act) => {
            const Icon = act.icon;
            return (
              <Link
                key={act.to}
                to={act.to}
                className={act.primary ? 'btn-primary' : 'btn-secondary'}
              >
                <Icon className="h-4 w-4" />
                {act.label}
              </Link>
            );
          })}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: user.role === 'donor' ? 'My Total Donations' : 'Total Donations', value: summary.totalDonations ?? 0 },
          { label: 'Currently Available', value: summary.availableDonations ?? 0 },
          { label: 'Active In-Progress', value: summary.reservedDonations ?? 0 },
          { label: 'Unread Notifications', value: unreadCount },
        ].map((stat) => (
          <div key={stat.label} className="card-surface p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{stat.label}</p>
            <p className="mt-2 text-3xl font-extrabold text-slate-900">{stat.value}</p>
          </div>
        ))}
      </div>

      <div className="card-surface p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">
            {user.role === 'volunteer' ? 'Recent Pickup Assignments' : 'Recent Activity'}
          </h2>
          <Link
            to={user.role === 'volunteer' ? '/pickups' : user.role === 'donor' ? '/my-donations' : '/donations'}
            className="text-sm font-semibold text-[#15803D] hover:underline"
          >
            View all
          </Link>
        </div>

        {recentItems.length === 0 ? (
          <p className="text-sm text-slate-500">No recent records yet.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {recentItems.map((item) => {
              const title = item.foodName || item.donation?.foodName || 'Food Donation';
              const targetId = item.donation?.id || item.id;
              return (
                <div key={item.id} className="flex flex-col justify-between gap-2 py-3 sm:flex-row sm:items-center">
                  <div>
                    <Link to={`/donations/${targetId}`} className="font-semibold text-slate-900 hover:text-[#15803D]">
                      {title}
                    </Link>
                    <p className="text-xs text-slate-500">
                      {item.pickupArea || item.donation?.pickupArea || ''} · Deadline:{' '}
                      {formatDateTime(item.collectionDeadline || item.donation?.collectionDeadline)}
                    </p>
                  </div>
                  <StatusBadge status={item.status} />
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
