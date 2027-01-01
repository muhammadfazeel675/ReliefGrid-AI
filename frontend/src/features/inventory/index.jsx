import { ADMIN_ROLES, ROLES } from '../../lib/roles';
import InventoryPage, { InventoryWidget } from './InventoryPage';
import ItemPage from './ItemPage';
import StockFormPage from './StockFormPage';

const canView = [...ADMIN_ROLES, ROLES.WAREHOUSE_MANAGER];
const manager = [ROLES.WAREHOUSE_MANAGER];

export default {
  id: 'inventory',
  routes: [
    { path: '/inventory', element: <InventoryPage />, roles: canView },
    { path: '/inventory/record', element: <StockFormPage />, roles: manager },
    { path: '/inventory/items/:code', element: <ItemPage />, roles: canView },
  ],
  nav: [
    { to: '/inventory', label: 'Inventory', section: 'Operations', order: 21, end: true, roles: canView },
    { to: '/inventory/record', label: 'Record stock', section: 'Operations', order: 22, roles: manager },
  ],
  widgets: [{ id: 'stock-alerts', title: 'Stock that needs attention', roles: manager, order: 12, Component: InventoryWidget }],
};
