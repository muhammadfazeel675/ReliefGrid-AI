import AccountsPage from './AccountsPage';
import { ROLES } from '../../lib/roles';

export default {
  id: 'account-management',
  routes: [{ path: '/admin/accounts', element: <AccountsPage />, roles: [ROLES.SYSTEM_ADMIN] }],
  nav: [{ to: '/admin/accounts', label: 'Accounts', section: 'Administration', roles: [ROLES.SYSTEM_ADMIN], order: 20, end: true }],
};
