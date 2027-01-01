// Values shared by the Sprint 2 operations modules: incidents, relief requests and inventory.
const INCIDENT_TYPES = ['flood', 'earthquake', 'fire', 'displacement', 'other'];
const SEVERITIES = ['critical', 'high', 'medium', 'low'];
const REMOTENESS = ['urban', 'semi_urban', 'rural', 'remote'];

// Lifecycle order (IM-03): Reported -> Active -> Contained -> Resolved. Each status can only
// move to the one after it. Resolved incidents are closed and archived.
const INCIDENT_STATUSES = ['reported', 'active', 'contained', 'resolved'];
const CLOSED_STATUS = 'resolved';

function nextStatus(status) {
  return INCIDENT_STATUSES[INCIDENT_STATUSES.indexOf(status) + 1] || null;
}

const REQUEST_STATUSES = ['pending', 'in_review', 'assigned', 'fulfilled', 'escalated'];
const NEED_TYPES = ['food', 'water', 'shelter', 'medical', 'clothing', 'other'];

const TRANSACTION_TYPES = ['in', 'out'];

module.exports = {
  INCIDENT_TYPES,
  SEVERITIES,
  REMOTENESS,
  INCIDENT_STATUSES,
  CLOSED_STATUS,
  nextStatus,
  REQUEST_STATUSES,
  NEED_TYPES,
  TRANSACTION_TYPES,
};
