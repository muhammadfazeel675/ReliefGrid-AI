import { ADMIN_ROLES, ROLES } from '../../lib/roles';
import IncidentListPage from './IncidentListPage';

const roles = [...ADMIN_ROLES, ROLES.FIELD_COORDINATOR, ROLES.WAREHOUSE_MANAGER];

export default {
  id: 'incident-list',
  routes: [{ path: '/incidents', element: <IncidentListPage />, roles }],
  nav: [{ to: '/incidents', label: 'Incidents', section: 'Operations', order: 10, end: true, roles }],
};
