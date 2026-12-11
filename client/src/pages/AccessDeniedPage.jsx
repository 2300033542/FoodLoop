import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';

export function AccessDeniedPage() {
  return (
    <div className="mx-auto max-w-md py-16 text-center">
      <div className="card-surface p-8">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-700">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <h1 className="text-2xl font-bold text-slate-900">Access Denied</h1>
        <p className="mt-2 text-sm text-slate-600">
          Your current role does not have permission to view this page.
        </p>
        <Link to="/dashboard" className="btn-primary mt-6">
          Return to Dashboard
        </Link>
      </div>
    </div>
  );
}
