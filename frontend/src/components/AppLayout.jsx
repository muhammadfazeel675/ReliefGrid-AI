import { Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import NavMenu from './NavMenu';

// Page frame for logged-in pages.
// Foundation version; Marwa's UX-02 work (S1-22, S1-23) makes it the responsive base layout.
export default function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  return (
    <div className="flex min-h-screen">
      <aside className="w-60 bg-slate-900 p-4 text-white">
        <p className="mb-6 font-bold">ReliefGrid AI</p>
        <NavMenu />
      </aside>
      <div className="flex-1">
        <header className="flex justify-between border-b bg-white px-6 py-3">
          <span>{user?.name}</span>
          <button
            type="button"
            className="btn-secondary"
            onClick={async () => {
              await logout();
              navigate('/login');
            }}
          >
            Log out
          </button>
        </header>
        <main id="main" className="p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
