import { Navigate, Route, Routes } from 'react-router-dom';
import AppLayout from './components/AppLayout';
import RequireAuth from './components/RequireAuth';
import NotFoundPage from './components/NotFoundPage';
import { routes } from './features/registry';

// Routes come from the feature registry, so a feature adds its pages without editing this file.
export default function App() {
  const publicRoutes = routes.filter((r) => r.public);
  const privateRoutes = routes.filter((r) => !r.public);

  return (
    <Routes>
      {publicRoutes.map((r) => (
        <Route key={r.path} path={r.path} element={r.element} />
      ))}
      <Route
        element={
          <RequireAuth>
            <AppLayout />
          </RequireAuth>
        }
      >
        <Route index element={<Navigate to="/dashboard" replace />} />
        {privateRoutes.map((r) => (
          <Route key={r.path} path={r.path} element={<RequireAuth roles={r.roles}>{r.element}</RequireAuth>} />
        ))}
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
