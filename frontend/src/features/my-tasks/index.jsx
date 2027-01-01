import { ROLES } from '../../lib/roles';
import { MyTasksPage, TaskWidget } from './MyTasks';

const roles = [ROLES.FIELD_COORDINATOR, ROLES.WAREHOUSE_MANAGER];

export default {
  id: 'my-tasks',
  routes: [{ path: '/my-tasks', element: <MyTasksPage />, roles }],
  nav: [{ to: '/my-tasks', label: 'My tasks', section: 'Operations', order: 8, roles }],
  widgets: [{ id: 'my-tasks', title: 'My tasks', roles, order: 10, Component: TaskWidget }],
};
