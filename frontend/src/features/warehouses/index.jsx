import { ROLES } from '../../lib/roles';
import WarehousesPage from './WarehousesPage';

const roles = [ROLES.SYSTEM_ADMIN];

export default {
  id: 'warehouses',
  routes: [{ path: '/warehouses', element: <WarehousesPage />, roles }],
  nav: [{ to: '/warehouses', label: 'Warehouses', section: 'Operations', order: 20, roles }],
};
