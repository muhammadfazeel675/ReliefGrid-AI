// Roles and the modules each role can reach (AC-01, UX-04).
const ROLES = Object.freeze({
  SYSTEM_ADMIN: 'system_admin',
  NGO_ADMIN: 'ngo_admin',
  WAREHOUSE_MANAGER: 'warehouse_manager',
  FIELD_COORDINATOR: 'field_coordinator',
  VOLUNTEER: 'volunteer',
  DONOR: 'donor',
});

const ALL_ROLES = Object.values(ROLES);

const ROLE_LABELS = Object.freeze({
  system_admin: 'System Administrator',
  ngo_admin: 'NGO Administrator',
  warehouse_manager: 'Warehouse Manager',
  field_coordinator: 'Field Coordinator',
  volunteer: 'Volunteer',
  donor: 'Donor',
});

const ADMIN_ROLES = [ROLES.SYSTEM_ADMIN, ROLES.NGO_ADMIN];

const ACCOUNT_STATUS = Object.freeze({
  PENDING: 'pending_verification',
  ACTIVE: 'active',
  SUSPENDED: 'suspended',
});

module.exports = { ROLES, ALL_ROLES, ROLE_LABELS, ADMIN_ROLES, ACCOUNT_STATUS };
