import CreateAccountPage from './CreateAccountPage';
import { ROLES } from '../../lib/roles';

export default {
  id: 'accounts',
  routes: [{ path: '/admin/accounts/new', element: <CreateAccountPage />, roles: [ROLES.SYSTEM_ADMIN] }],
  nav: [{ to: '/admin/accounts/new', label: 'Create account', section: 'Administration', roles: [ROLES.SYSTEM_ADMIN], order: 21 }],
};
