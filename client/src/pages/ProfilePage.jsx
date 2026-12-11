import { useState } from 'react';
import { KeyRound, Save } from 'lucide-react';
import { api } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { getApiErrorMessage } from '../utils/formatters.js';

export function ProfilePage() {
  const { user, refreshUser } = useAuth();

  const [profile, setProfile] = useState({
    name: user?.name || '',
    organizationName: user?.organizationName || '',
    phone: user?.phone || '',
    city: user?.city || '',
    address: user?.address || '',
  });
  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
  });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');
    try {
      await api.patch('/auth/profile', profile);
      await refreshUser();
      setMessage('Profile updated successfully.');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not update profile.'));
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');
    try {
      await api.patch('/auth/password', passwords);
      setPasswords({ currentPassword: '', newPassword: '' });
      setMessage('Password changed and older sessions invalidated.');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not update password.'));
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Profile & Security Settings</h1>
        <p className="text-sm text-slate-600">Manage your account contact details and password.</p>
      </div>

      {message && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          {message}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      <form onSubmit={handleProfileSave} className="card-surface p-6 space-y-4">
        <h2 className="text-lg font-bold text-slate-900">Account Details</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Full Name</label>
            <input
              value={profile.name}
              onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))}
              required
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Email (Read-only)</label>
            <input value={user?.email || ''} disabled className="input-field bg-slate-100" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Organization</label>
            <input
              value={profile.organizationName}
              onChange={(e) => setProfile((p) => ({ ...p, organizationName: e.target.value }))}
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Phone</label>
            <input
              value={profile.phone}
              onChange={(e) => setProfile((p) => ({ ...p, phone: e.target.value }))}
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">City</label>
            <input
              value={profile.city}
              onChange={(e) => setProfile((p) => ({ ...p, city: e.target.value }))}
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Address</label>
            <input
              value={profile.address}
              onChange={(e) => setProfile((p) => ({ ...p, address: e.target.value }))}
              className="input-field"
            />
          </div>
        </div>
        <button type="submit" className="btn-primary">
          <Save className="h-4 w-4" /> Save Profile
        </button>
      </form>

      <form onSubmit={handlePasswordChange} className="card-surface p-6 space-y-4">
        <h2 className="text-lg font-bold text-slate-900">Change Password</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Current Password</label>
            <input
              type="password"
              required
              value={passwords.currentPassword}
              onChange={(e) => setPasswords((p) => ({ ...p, currentPassword: e.target.value }))}
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">New Password (8+ chars, letter & number)</label>
            <input
              type="password"
              required
              minLength={8}
              value={passwords.newPassword}
              onChange={(e) => setPasswords((p) => ({ ...p, newPassword: e.target.value }))}
              className="input-field"
            />
          </div>
        </div>
        <button type="submit" className="btn-secondary">
          <KeyRound className="h-4 w-4" /> Update Password
        </button>
      </form>
    </div>
  );
}
