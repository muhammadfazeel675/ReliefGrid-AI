import { useAuth } from '../../context/AuthContext';
import { canAccess } from '../../lib/roles';
import { widgets as registryWidgets } from '../registry';
import { dashboardWidgets } from './widgets';

// Role-specific dashboard (UX-04, S1-18). Shows this role's widgets plus any widget other
// features register (for example the announcement bulletin).
export default function DashboardPage() {
  const { user } = useAuth();
  const visible = [...dashboardWidgets, ...registryWidgets]
    .filter((w) => canAccess(user.role, w.roles))
    .sort((a, b) => (a.order ?? 50) - (b.order ?? 50));

  return (
    <section>
      <h1 className="text-2xl font-semibold">Welcome, {user.name.split(' ')[0]}</h1>
      <p className="mt-1 text-slate-600">
        {user.roleLabel} · {user.organization}
      </p>
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        {visible.map(({ id, title, Component, wide }) => (
          <article key={id} className={`card ${wide ? 'lg:col-span-2' : ''}`} aria-labelledby={`w-${id}`}>
            <h2 id={`w-${id}`} className="mb-4 text-base font-semibold text-slate-900">
              {title}
            </h2>
            <Component />
          </article>
        ))}
      </div>
    </section>
  );
}
