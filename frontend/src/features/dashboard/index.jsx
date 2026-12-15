import DashboardPage from './DashboardPage';

export default {
  id: 'dashboard',
  routes: [{ path: '/dashboard', element: <DashboardPage /> }],
  nav: [{ to: '/dashboard', label: 'Dashboard', section: 'Overview', order: 1, end: true }],
};
