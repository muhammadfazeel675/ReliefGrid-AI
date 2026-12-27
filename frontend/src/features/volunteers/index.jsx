import { ADMIN_ROLES, ROLES } from '../../lib/roles';
import AvailabilityWidget from './AvailabilityWidget';
import SkillsPage from './SkillsPage';
import VolunteerDirectoryPage from './VolunteerDirectoryPage';
import VolunteerRegisterPage from './VolunteerRegisterPage';

const canSearch = [...ADMIN_ROLES, ROLES.FIELD_COORDINATOR];

export default {
  id: 'volunteers',
  routes: [
    { path: '/volunteer/register', element: <VolunteerRegisterPage />, public: true },
    { path: '/volunteers', element: <VolunteerDirectoryPage />, roles: canSearch },
    { path: '/admin/skills', element: <SkillsPage />, roles: [ROLES.SYSTEM_ADMIN] },
  ],
  nav: [
    { to: '/volunteers', label: 'Volunteers', section: 'Operations', order: 14, roles: canSearch },
    { to: '/admin/skills', label: 'Volunteer skills', section: 'Administration', order: 45, roles: [ROLES.SYSTEM_ADMIN] },
  ],
  widgets: [{ id: 'availability', title: 'My availability', roles: [ROLES.VOLUNTEER], order: 1, Component: AvailabilityWidget }],
};
