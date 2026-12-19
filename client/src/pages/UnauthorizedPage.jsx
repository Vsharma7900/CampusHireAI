import { Link } from 'react-router-dom';
import { Home, ShieldBan } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export function UnauthorizedPage() {
  const { user } = useAuth();

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-lg flex-col items-center justify-center px-4 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-red-50 text-red-600">
        <ShieldBan className="h-8 w-8" aria-hidden="true" />
      </div>
      <p className="mt-6 text-xs font-bold uppercase tracking-widest text-red-600">
        403 — Forbidden
      </p>
      <h1 className="mt-2 text-3xl font-extrabold text-slate-900">
        Access Restricted
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-slate-600">
        Your current role ({user?.role || 'guest'}) does not have permission to
        view this section. Switch roles using the Dev Role-Switcher in the
        navbar or return to the home page.
      </p>

      <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
        <Link
          to="/"
          className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700"
        >
          <Home className="h-4 w-4" aria-hidden="true" />
          Back to Home
        </Link>
        {user ? (
          <Link
            to={user.role === 'admin' ? '/admin' : '/student'}
            className="inline-flex items-center rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
          >
            Go to My Dashboard
          </Link>
        ) : null}
      </div>
    </div>
  );
}

export default UnauthorizedPage;
