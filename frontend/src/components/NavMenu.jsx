import { NavLink } from 'react-router-dom';
import { navItems } from '../features/registry';

// Navigation built from the feature registry.
// Foundation version; Zoha's UX-04 work (S1-17) filters it by role and groups it.
export default function NavMenu() {
  return (
    <nav aria-label="Main navigation">
      <ul className="space-y-1">
        {navItems.map((item) => (
          <li key={item.to}>
            <NavLink to={item.to} className="block rounded-md px-3 py-2 text-sm text-slate-200 hover:bg-slate-800">
              {item.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
