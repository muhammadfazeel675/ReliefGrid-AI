import { Link, useNavigate } from 'react-router-dom';
import Alert from '../../components/Alert';
import DataTable from '../../components/DataTable';
import FilterBar from '../../components/FilterBar';
import StatusBadge from '../../components/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { useLiveData, useSessionState } from '../../lib/hooks';
import { dayRange, formatDateTime, INCIDENT_STATUSES, INCIDENT_STATUS_TONES, INCIDENT_TYPES, SEVERITIES, SEVERITY_TONES, toOptions } from '../../lib/operations';
import { ADMIN_ROLES } from '../../lib/roles';

// Incident list with search and combined filters (IM-08, S2-30).
const EMPTY = { q: '', type: '', severity: '', status: '', location: '', from: '', to: '', archived: false };
const FIELDS = [
  { name: 'q', label: 'Search', type: 'text', placeholder: 'Name, ID or location', wide: true },
  { name: 'type', label: 'Type', type: 'select', options: toOptions(INCIDENT_TYPES) },
  { name: 'severity', label: 'Severity', type: 'select', options: toOptions(SEVERITIES) },
  { name: 'status', label: 'Status', type: 'select', options: toOptions(INCIDENT_STATUSES) },
  { name: 'location', label: 'Location', type: 'text' },
  { name: 'from', label: 'Created from', type: 'date' },
  { name: 'to', label: 'Created to', type: 'date' },
  { name: 'archived', label: 'Include resolved incidents', type: 'checkbox' },
];
const RANK = Object.keys(SEVERITIES);

const columns = [
  { key: 'incidentId', header: 'ID', filterable: false, render: (r) => <Link to={`/incidents/${r.incidentId}`} className="whitespace-nowrap font-medium text-brand-700 underline">{r.incidentId}</Link> },
  { key: 'name', header: 'Incident', filterable: false },
  { key: 'severity', header: 'Severity', filterable: false, sortValue: (r) => RANK.indexOf(r.severity), render: (r) => <StatusBadge label={SEVERITIES[r.severity]} tone={SEVERITY_TONES[r.severity]} /> },
  { key: 'score', header: 'Score', filterable: false, sortValue: (r) => r.score.value, render: (r) => `${r.score.value} (${SEVERITIES[r.score.level]})` },
  { key: 'status', header: 'Status', filterable: false, render: (r) => <StatusBadge label={INCIDENT_STATUSES[r.status]} tone={INCIDENT_STATUS_TONES[r.status]} /> },
  { key: 'affectedPopulation', header: 'People affected', filterable: false, render: (r) => r.affectedPopulation.toLocaleString() },
  { key: 'createdAt', header: 'Created', filterable: false, render: (r) => formatDateTime(r.createdAt) },
];

export default function IncidentListPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [filters, setFilters] = useSessionState('rg-incident-filters', EMPTY);
  const { data, error } = useLiveData('/incidents', dayRange(filters), ['incidents']);

  return (
    <section className="space-y-4">
      <div className="flex items-end justify-between">
        <h1 className="text-2xl font-semibold">Incidents</h1>
        {ADMIN_ROLES.includes(user.role) && (
          <Link to="/incidents/new" className="btn-primary">
            New incident
          </Link>
        )}
      </div>
      <FilterBar label="Incident filters" fields={FIELDS} values={filters} onChange={setFilters} />
      {error && <Alert type="error">{error.message}</Alert>}
      <p role="status" className="text-sm text-slate-600">
        {data ? `${data.total} incident${data.total === 1 ? '' : 's'}${data.total > data.incidents.length ? `, showing the latest ${data.incidents.length}` : ''}` : 'Loading…'}
      </p>
      <DataTable
        caption="Incidents"
        stateKey="incidents"
        columns={columns}
        rows={data?.incidents || []}
        emptyMessage="No incidents match these filters."
        onRowClick={(r) => navigate(`/incidents/${r.incidentId}`)}
      />
    </section>
  );
}
