import { ADMIN_ROLES } from '../../lib/roles';
import RequestDashboardPage, { RequestSummary } from './RequestDashboardPage';

export default {
  id: 'request-dashboard',
  routes: [{ path: '/requests/dashboard', element: <RequestDashboardPage />, roles: ADMIN_ROLES }],
  nav: [{ to: '/requests/dashboard', label: 'Request dashboard', section: 'Operations', order: 13, roles: ADMIN_ROLES }],
  widgets: [{ id: 'request-summary', title: 'Relief requests', roles: ADMIN_ROLES, order: 20, Component: RequestSummary }],
};
