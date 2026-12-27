import { Link } from 'react-router-dom';
import StatusBadge from '../../components/StatusBadge';
import { formatDateTime, NEED_TYPES, REQUEST_STATUSES, REQUEST_STATUS_TONES, SEVERITIES, SEVERITY_TONES } from '../../lib/operations';

const RANK = Object.keys(SEVERITIES);

// Table columns shared by the request queue and the request dashboard.
export const requestColumns = [
  { key: 'referenceNo', header: 'Reference', filterable: false, render: (r) => <Link to={`/requests/${r.referenceNo}`} className="whitespace-nowrap font-medium text-brand-700 underline">{r.referenceNo}</Link> },
  { key: 'submittedAt', header: 'Submitted', filterable: false, render: (r) => formatDateTime(r.submittedAt) },
  { key: 'locationText', header: 'Location', filterable: false },
  { key: 'needType', header: 'Category', filterable: false, render: (r) => NEED_TYPES[r.needType] },
  { key: 'urgency', header: 'Urgency', filterable: false, sortValue: (r) => RANK.indexOf(r.urgency), render: (r) => <StatusBadge label={SEVERITIES[r.urgency]} tone={SEVERITY_TONES[r.urgency]} /> },
  { key: 'status', header: 'Status', filterable: false, render: (r) => <StatusBadge label={REQUEST_STATUSES[r.status]} tone={REQUEST_STATUS_TONES[r.status]} /> },
  { key: 'incident', header: 'Incident', filterable: false, sortValue: (r) => r.incident?.name, render: (r) => r.incident?.name || 'None' },
  { key: 'assignedTo', header: 'Coordinator', filterable: false, sortValue: (r) => r.assignedTo?.name, render: (r) => r.assignedTo?.name || 'Not assigned' },
];
