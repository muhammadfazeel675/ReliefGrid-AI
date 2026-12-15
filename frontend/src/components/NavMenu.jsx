import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { navItems } from '../features/registry';
import { canAccess } from '../lib/roles';

// Role-specific navigation (UX-04, S1-17). Items come from the feature registry and are shown
// only to the roles allowed to open them, grouped into sections.
const SECTION_ORDER = ['Overview', 'Operations', 'Administration', 'Account', 'Support'];

export default function NavMenu() {
  const { user } = useAuth();
  const items = navItems.filter((item) => canAccess(user?.role, item.roles));
  const sections = [...new Set(items.map((i) => i.section || 'Overview'))].sort(
    (a, b) => (SECTION_ORDER.indexOf(a) + 1 || 99) - (SECTION_ORDER.indexOf(b) + 1 || 99)
  );

  return (
    <nav aria-label="Main navigation" className="space-y-6">
      {sections.map((section) => (
        <div key={section}>
          <h2 className="px-3 text-xs font-semibold uppercase tracking-wide text-slate-400">{section}</h2>
          <ul className="mt-2 space-y-1">
            {items
              .filter((i) => (i.section || 'Overview') === section)
              .map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      `block rounded-md px-3 py-2 text-sm font-medium ${
                        isActive ? 'bg-brand-600 text-white' : 'text-slate-200 hover:bg-slate-800 hover:text-white'
                      }`
                    }
                  >
                    {item.label}
                  </NavLink>
                </li>
              ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}
