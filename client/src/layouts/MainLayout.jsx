import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  ClipboardList,
  Leaf,
  LogOut,
  Menu,
  PackagePlus,
  ShieldCheck,
  Truck,
  UserCircle,
  Utensils,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export function MainLayout() {
  const { user, unreadCount, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navItems = [
    { to: '/donations', label: 'Browse Food', icon: Utensils, show: true },
    { to: '/dashboard', label: 'Dashboard', icon: Leaf, show: Boolean(user) },
    {
      to: '/donations/new',
      label: 'Donate Food',
      icon: PackagePlus,
      show: user && (user.role === 'donor' || user.role === 'admin'),
    },
    {
      to: '/my-donations',
      label: 'My Donations',
      icon: ClipboardList,
      show: user && (user.role === 'donor' || user.role === 'admin'),
    },
    {
      to: '/requests',
      label: 'Requests',
      icon: ClipboardList,
      show: user && ['donor', 'ngo', 'admin'].includes(user.role),
    },
    {
      to: '/pickups',
      label: 'Pickups',
      icon: Truck,
      show: user && ['volunteer', 'ngo', 'donor', 'admin'].includes(user.role),
    },
    { to: '/analytics', label: 'Analytics', icon: BarChart3, show: Boolean(user) },
    {
      to: '/admin',
      label: 'Admin',
      icon: ShieldCheck,
      show: user && user.role === 'admin',
    },
  ].filter((item) => item.show);

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAF5]">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#15803D] text-white">
              <Leaf className="h-5 w-5" />
            </div>
            <div>
              <span className="text-lg font-bold tracking-tight text-slate-900">FoodLoop</span>
              <span className="hidden text-xs text-slate-500 sm:block">Smart Food Donation</span>
            </div>
          </Link>

          <nav className="hidden items-center gap-1 lg:flex">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/donations'}
                  className={({ isActive }) =>
                    `inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 py-2 text-sm font-medium transition ${
                      isActive
                        ? 'bg-emerald-50 text-[#15803D]'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`
                  }
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </NavLink>
              );
            })}
          </nav>

          <div className="hidden items-center gap-2 lg:flex">
            {user ? (
              <>
                <Link
                  to="/notifications"
                  className="relative rounded-xl p-2 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
                  aria-label="Notifications"
                >
                  <Bell className="h-5 w-5" />
                  {unreadCount > 0 && (
                    <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#15803D] px-1 text-[11px] font-bold text-white">
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                  )}
                </Link>
                <Link
                  to="/profile"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  <UserCircle className="h-4 w-4 text-[#15803D]" />
                  <span className="max-w-[120px] truncate">{user.name}</span>
                  <span className="rounded-md bg-emerald-50 px-1.5 py-0.5 text-[11px] font-semibold uppercase text-[#15803D]">
                    {user.role}
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium text-slate-600 hover:bg-rose-50 hover:text-rose-700"
                >
                  <LogOut className="h-4 w-4" />
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn-secondary">
                  Sign In
                </Link>
                <Link to="/register" className="btn-primary">
                  Get Started
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="rounded-xl p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="border-t border-slate-200 bg-white px-4 py-3 lg:hidden">
            <div className="flex flex-col gap-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium ${
                        isActive ? 'bg-emerald-50 text-[#15803D]' : 'text-slate-700'
                      }`
                    }
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </NavLink>
                );
              })}
              {user ? (
                <>
                  <Link
                    to="/notifications"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700"
                  >
                    <span className="flex items-center gap-2">
                      <Bell className="h-4 w-4" /> Notifications
                    </span>
                    {unreadCount > 0 && (
                      <span className="rounded-full bg-[#15803D] px-2 py-0.5 text-xs font-bold text-white">
                        {unreadCount}
                      </span>
                    )}
                  </Link>
                  <Link
                    to="/profile"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700"
                  >
                    <UserCircle className="h-4 w-4" /> Profile ({user.role})
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      handleLogout();
                    }}
                    className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-rose-700"
                  >
                    <LogOut className="h-4 w-4" /> Logout
                  </button>
                </>
              ) : (
                <div className="mt-2 flex gap-2">
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="btn-secondary flex-1"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileOpen(false)}
                    className="btn-primary flex-1"
                  >
                    Register
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        <Outlet />
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>
            <strong className="font-semibold text-slate-700">FoodLoop</strong> — Reduce Food Waste. Share Food. Help Communities.
          </p>
          <p>
            Safety Notice: All food descriptions, allergens, and deadlines are donor-declared. FoodLoop does not certify food safety.
          </p>
        </div>
      </footer>
    </div>
  );
}
