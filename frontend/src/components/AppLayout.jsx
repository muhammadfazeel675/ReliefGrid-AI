import { Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import NavMenu from './NavMenu';
import InactivityTimer from './InactivityTimer';
import NotificationBell from './NotificationBell';

// Responsive base layout (UX-02, S1-22): sidebar and content side by side from 1024px up,
// a skip link for keyboard users (S1-23), and the inactivity timer for logged-in pages (AC-05).
export default function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate('/login', { replace: true });
  }

  return (
    <div className="min-h-screen min-w-[1024px] bg-slate-50">
      <a href="#main" className="skip-link">
        Skip to main content
      </a>
      <div className="grid min-h-screen grid-cols-[15rem_1fr] xl:grid-cols-[17rem_1fr]">
        <aside className="flex flex-col bg-slate-900 px-3 py-5 text-white">
          <p className="mb-8 px-3 text-lg font-bold">
            ReliefGrid <span className="text-blue-300">AI</span>
          </p>
          <NavMenu />
        </aside>
        <div className="flex min-w-0 flex-col">
          <header className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-3 xl:px-10">
            <p className="text-sm text-slate-600">Disaster relief coordination</p>
            <div className="flex items-center gap-4">
              <NotificationBell />
              <div className="text-right">
                <p className="text-sm font-semibold text-slate-900">{user?.name}</p>
                <p className="text-xs text-slate-600">{user?.roleLabel || user?.role}</p>
              </div>
              <button type="button" onClick={handleLogout} className="btn-secondary">
                Log out
              </button>
            </div>
          </header>
          <main id="main" tabIndex={-1} className="flex-1 px-6 py-6 focus:outline-none xl:px-10">
            <div className="mx-auto max-w-7xl">
              <Outlet />
            </div>
          </main>
        </div>
      </div>
      <InactivityTimer />
    </div>
  );
}
