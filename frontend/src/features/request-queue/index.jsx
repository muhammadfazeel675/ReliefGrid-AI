import { ADMIN_ROLES, ROLES } from '../../lib/roles';
import RequestDetailPage from './RequestDetailPage';
import RequestQueuePage from './RequestQueuePage';

export default {
  id: 'request-queue',
  routes: [
    { path: '/requests', element: <RequestQueuePage />, roles: ADMIN_ROLES },
    { path: '/requests/:referenceNo', element: <RequestDetailPage />, roles: [...ADMIN_ROLES, ROLES.FIELD_COORDINATOR] },
  ],
  nav: [{ to: '/requests', label: 'Relief requests', section: 'Operations', order: 12, end: true, roles: ADMIN_ROLES }],
};
