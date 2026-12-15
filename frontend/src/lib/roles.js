// Same roles as backend/src/config/roles.js.
export const ROLES = {
  SYSTEM_ADMIN: 'system_admin',
  NGO_ADMIN: 'ngo_admin',
  WAREHOUSE_MANAGER: 'warehouse_manager',
  FIELD_COORDINATOR: 'field_coordinator',
  VOLUNTEER: 'volunteer',
  DONOR: 'donor',
};

export const ALL_ROLES = Object.values(ROLES);
export const ADMIN_ROLES = [ROLES.SYSTEM_ADMIN, ROLES.NGO_ADMIN];

export const ROLE_LABELS = {
  system_admin: 'System Administrator',
  ngo_admin: 'NGO Administrator',
  warehouse_manager: 'Warehouse Manager',
  field_coordinator: 'Field Coordinator',
  volunteer: 'Volunteer',
  donor: 'Donor',
};

export const STATUS_LABELS = {
  pending_verification: 'Pending verification',
  active: 'Active',
  suspended: 'Suspended',
};

export function canAccess(role, allowed) {
  if (!allowed || allowed === 'all') return true;
  return allowed.includes(role);
}
