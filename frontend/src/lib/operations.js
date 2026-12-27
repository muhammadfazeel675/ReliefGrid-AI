// Labels, colours and formatting shared by the Sprint 2 pages. Ids match
// backend/src/config/operations.js.
export const INCIDENT_TYPES = { flood: 'Flood', earthquake: 'Earthquake', fire: 'Fire', displacement: 'Displacement', other: 'Other' };
export const SEVERITIES = { critical: 'Critical', high: 'High', medium: 'Medium', low: 'Low' };
export const REMOTENESS = { urban: 'Urban, easy to reach', semi_urban: 'Semi-urban', rural: 'Rural', remote: 'Remote, hard to reach' };
export const INCIDENT_STATUSES = { reported: 'Reported', active: 'Active', contained: 'Contained', resolved: 'Resolved' };
export const REQUEST_STATUSES = { pending: 'Pending', in_review: 'In review', assigned: 'Assigned', fulfilled: 'Fulfilled', escalated: 'Escalated' };
export const NEED_TYPES = { food: 'Food', water: 'Drinking water', shelter: 'Shelter', medical: 'Medical help', clothing: 'Clothing', other: 'Something else' };

// Badge tones (see StatusBadge).
export const SEVERITY_TONES = { critical: 'danger', high: 'warning', medium: 'info', low: 'neutral' };
export const INCIDENT_STATUS_TONES = { reported: 'info', active: 'danger', contained: 'warning', resolved: 'success' };
export const REQUEST_STATUS_TONES = { pending: 'warning', in_review: 'info', assigned: 'info', fulfilled: 'success', escalated: 'danger' };

export const SEVERITY_COLORS = { critical: '#b91c1c', high: '#c2410c', medium: '#a16207', low: '#15803d' };

export const toOptions = (labels) => Object.entries(labels).map(([value, label]) => ({ value, label }));

export function formatDateTime(value) {
  return value ? new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '';
}

export function formatDate(value) {
  return value ? new Date(value).toLocaleDateString(undefined, { dateStyle: 'medium' }) : '';
}

// Turns the from/to days of a date filter into exact times: whole days in the user's time zone.
export function dayRange({ from, to, ...rest }) {
  return {
    ...rest,
    from: from ? new Date(`${from}T00:00:00`).toISOString() : '',
    to: to ? new Date(`${to}T23:59:59.999`).toISOString() : '',
  };
}
