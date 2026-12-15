import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../lib/api';
import { canAccess, ROLE_LABELS, ROLES, STATUS_LABELS } from '../../lib/roles';
import { navItems } from '../registry';
import { useAuth } from '../../context/AuthContext';

// Role-specific dashboard widgets (UX-04, S1-18).

function Stat({ label, value }) {
  return (
    <div className="rounded-md bg-slate-50 p-3">
      <p className="text-2xl font-semibold text-slate-900">{value ?? '–'}</p>
      <p className="text-xs text-slate-600">{label}</p>
    </div>
  );
}

function useUsers() {
  const [users, setUsers] = useState(null);
  useEffect(() => {
    api
      .get('/users')
      .then((d) => setUsers(d.users))
      .catch(() => setUsers([]));
  }, []);
  return users;
}

function AccountStats() {
  const users = useUsers();
  const count = (status) => users?.filter((u) => u.status === status).length;
  return (
    <>
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Stat label="All accounts" value={users?.length} />
        {Object.keys(STATUS_LABELS).map((s) => (
          <Stat key={s} label={STATUS_LABELS[s]} value={count(s)} />
        ))}
      </div>
      <Link to="/admin/accounts" className="mt-4 inline-block text-sm font-medium text-brand-700 underline">
        Manage accounts
      </Link>
    </>
  );
}

function TeamByRole() {
  const users = useUsers();
  return (
    <ul className="divide-y divide-slate-100 text-sm">
      {Object.entries(ROLE_LABELS).map(([role, label]) => (
        <li key={role} className="flex justify-between py-2">
          <span>{label}</span>
          <span className="font-semibold">{users ? users.filter((u) => u.role === role && u.status === 'active').length : '–'}</span>
        </li>
      ))}
    </ul>
  );
}

function RecentActivity() {
  const [items, setItems] = useState(null);
  useEffect(() => {
    api
      .get('/audit-logs', { limit: 10 })
      .then((d) => setItems(d.items))
      .catch(() => setItems([]));
  }, []);
  if (!items) return <p className="text-sm text-slate-600">Loading…</p>;
  if (!items.length) return <p className="text-sm text-slate-600">No activity yet.</p>;
  return (
    <>
      <ul className="divide-y divide-slate-100 text-sm">
        {items.map((i) => (
          <li key={i._id} className="flex justify-between gap-3 py-2">
            <span>
              <code className="text-xs">{i.action}</code> <span className="text-slate-600">{i.userEmail || 'System'}</span>
            </span>
            <time className="shrink-0 text-xs text-slate-600" dateTime={i.createdAt}>
              {new Date(i.createdAt).toLocaleString()}
            </time>
          </li>
        ))}
      </ul>
      <Link to="/admin/audit" className="mt-3 inline-block text-sm font-medium text-brand-700 underline">
        Open audit log
      </Link>
    </>
  );
}

function QuickLinks() {
  const { user } = useAuth();
  const links = navItems.filter((i) => i.to !== '/dashboard' && canAccess(user?.role, i.roles));
  return (
    <ul className="grid grid-cols-2 gap-2 text-sm">
      {links.map((l) => (
        <li key={l.to}>
          <Link to={l.to} className="block rounded-md border border-slate-200 px-3 py-2 font-medium text-brand-700 hover:bg-brand-50">
            {l.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}

function Upcoming({ items }) {
  return (
    <ul className="space-y-2 text-sm">
      {items.map((item) => (
        <li key={item} className="flex items-center justify-between rounded-md bg-slate-50 px-3 py-2">
          <span>{item}</span>
          <span className="rounded-full border border-slate-300 bg-white px-2 py-0.5 text-xs text-slate-700">Coming in a later sprint</span>
        </li>
      ))}
    </ul>
  );
}

export const dashboardWidgets = [
  { id: 'account-stats', title: 'Accounts', roles: [ROLES.SYSTEM_ADMIN], order: 10, Component: AccountStats },
  { id: 'recent-activity', title: 'Recent activity', roles: [ROLES.SYSTEM_ADMIN], order: 30, Component: RecentActivity },
  { id: 'team', title: 'Active team members by role', roles: [ROLES.NGO_ADMIN], order: 10, Component: TeamByRole },
  {
    id: 'ngo-ops',
    title: 'Operations',
    roles: [ROLES.NGO_ADMIN],
    order: 20,
    Component: () => <Upcoming items={['Incidents and GIS map', 'Relief request queue', 'Volunteer directory']} />,
  },
  {
    id: 'warehouse',
    title: 'Warehouses and stock',
    roles: [ROLES.WAREHOUSE_MANAGER],
    order: 10,
    Component: () => <Upcoming items={['Inventory dashboard', 'Stock-in and stock-out', 'Low-stock and expiry alerts']} />,
  },
  {
    id: 'field',
    title: 'My field tasks',
    roles: [ROLES.FIELD_COORDINATOR],
    order: 10,
    Component: () => <Upcoming items={['Assigned incidents', 'Delivery updates', 'Emergency guidance chatbot']} />,
  },
  {
    id: 'volunteer',
    title: 'My volunteering',
    roles: [ROLES.VOLUNTEER],
    order: 10,
    Component: () => <Upcoming items={['Availability toggle', 'Assigned tasks', 'Hours log']} />,
  },
  {
    id: 'donor',
    title: 'Transparency',
    roles: [ROLES.DONOR],
    order: 10,
    Component: () => <Upcoming items={['Verified distribution records', 'Resource usage summary']} />,
  },
  { id: 'quick-links', title: 'Quick links', order: 90, Component: QuickLinks },
];
