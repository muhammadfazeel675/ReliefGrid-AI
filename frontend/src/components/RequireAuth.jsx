import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Sends visitors without a session to the login page.
// Foundation version; Zoha's UX-04 work (S1-16) adds the role check for each page.
export default function RequireAuth({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <p className="p-6 text-slate-600">Loading…</p>;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}
