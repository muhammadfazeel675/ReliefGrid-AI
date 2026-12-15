import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { canAccess } from '../lib/roles';

// Route guard (UX-04, S1-16): sends visitors without a session to the login page and shows an
// access message when the user's role may not open the page. The API checks roles again.
export default function RequireAuth({ roles, children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center" role="status">
        <span className="text-slate-600">Loading…</span>
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (!canAccess(user.role, roles)) {
    return (
      <section className="mx-auto max-w-lg py-16 text-center">
        <h1 className="text-2xl font-semibold">You do not have access to this page</h1>
        <p className="mt-2 text-slate-600">This page is not available for the {user.roleLabel || user.role} role.</p>
        <Link to="/dashboard" className="btn-primary mt-6 inline-flex">
          Back to dashboard
        </Link>
      </section>
    );
  }
  return children;
}
