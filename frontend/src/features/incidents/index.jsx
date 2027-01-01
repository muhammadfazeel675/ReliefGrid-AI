import { ADMIN_ROLES, ROLES } from '../../lib/roles';
import IncidentCreatePage from './IncidentCreatePage';
import IncidentDetailPage from './IncidentDetailPage';
import IncidentMapPage from './IncidentMapPage';
import AssignmentPanel from './AssignmentPanel';
import SeverityPanel from './SeverityPanel';

const STAFF = [...ADMIN_ROLES, ROLES.FIELD_COORDINATOR, ROLES.WAREHOUSE_MANAGER];

export default {
  id: 'incidents',
  routes: [
    { path: '/incidents/new', element: <IncidentCreatePage />, roles: ADMIN_ROLES },
    { path: '/incidents/map', element: <IncidentMapPage />, roles: STAFF },
    { path: '/incidents/:incidentId', element: <IncidentDetailPage />, roles: STAFF },
  ],
  nav: [{ to: '/incidents/map', label: 'Incident map', section: 'Operations', order: 11, roles: STAFF }],
  incidentPanels: [
    { id: 'severity', slot: 'side', order: 20, Component: SeverityPanel },
    { id: 'assignments', slot: 'side', order: 30, Component: AssignmentPanel },
  ],
};
