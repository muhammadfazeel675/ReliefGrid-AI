import AuditLogPage from './AuditLogPage';
import { ROLES } from '../../lib/roles';

export default {
  id: 'audit',
  routes: [{ path: '/admin/audit', element: <AuditLogPage />, roles: [ROLES.SYSTEM_ADMIN] }],
  nav: [{ to: '/admin/audit', label: 'Audit log', section: 'Administration', roles: [ROLES.SYSTEM_ADMIN], order: 25 }],
};
