import { Link } from 'react-router-dom';
import Alert from '../../components/Alert';
import MapView from '../../components/MapView';
import StatusBadge from '../../components/StatusBadge';
import { useLiveData, useSessionState } from '../../lib/hooks';
import { INCIDENT_STATUSES, INCIDENT_STATUS_TONES, INCIDENT_TYPES, SEVERITIES, SEVERITY_COLORS, SEVERITY_TONES, toOptions } from '../../lib/operations';

// GIS map of open incidents (IM-07, S2-7). Resolved incidents are left out by the API.
export default function IncidentMapPage() {
  const [filters, setFilters] = useSessionState('rg-incident-map', { type: '', severity: '' });
  const { data, error } = useLiveData('/incidents', filters, ['incidents']);
  const incidents = data?.incidents || [];

  const markers = incidents.map((i) => ({
    id: i.id,
    lat: i.lat,
    lng: i.lng,
    name: `${i.name}, ${SEVERITIES[i.severity]} severity`,
    color: SEVERITY_COLORS[i.severity],
    letter: SEVERITIES[i.severity][0],
    tooltip: `${INCIDENT_TYPES[i.type]} · ${SEVERITIES[i.severity]} · ${INCIDENT_STATUSES[i.status]}`,
    popup: (
      <div className="space-y-2 text-sm">
        <p className="text-xs text-slate-600">{i.incidentId}</p>
        <p className="text-base font-semibold">{i.name}</p>
        <p>
          {INCIDENT_TYPES[i.type]} · {i.affectedPopulation.toLocaleString()} people affected
        </p>
        <p className="flex gap-2">
          <StatusBadge label={SEVERITIES[i.severity]} tone={SEVERITY_TONES[i.severity]} />
          <StatusBadge label={INCIDENT_STATUSES[i.status]} tone={INCIDENT_STATUS_TONES[i.status]} />
        </p>
        <Link to={`/incidents/${i.incidentId}`} className="font-semibold underline">
          View incident
        </Link>
      </div>
    ),
  }));

  const select = (name, label, options) => (
    <label className="text-sm font-medium">
      {label}
      <select value={filters[name]} onChange={(e) => setFilters({ ...filters, [name]: e.target.value })} className="input mt-1 w-44">
        <option value="">Any</option>
        {toOptions(options).map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <section>
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Incident map</h1>
          <p className="mt-1 text-slate-600" role="status">
            {data ? `${incidents.length} open incident${incidents.length === 1 ? '' : 's'}` : 'Loading…'}
          </p>
        </div>
        <div className="flex gap-4">
          {select('type', 'Type', INCIDENT_TYPES)}
          {select('severity', 'Severity', SEVERITIES)}
        </div>
      </div>
      {error && (
        <Alert type="error" className="mt-4">
          {error.message}
        </Alert>
      )}
      <div className="mt-4">
        <MapView label="Map of open incidents" markers={markers} className="h-[34rem]" />
      </div>
      <ul aria-label="Map legend" className="mt-3 flex gap-6 text-sm">
        {Object.entries(SEVERITIES).map(([id, label]) => (
          <li key={id} className="flex items-center gap-2">
            <span aria-hidden="true" className="inline-flex h-5 w-5 items-center justify-center rounded-full text-xs font-bold text-white" style={{ background: SEVERITY_COLORS[id] }}>
              {label[0]}
            </span>
            {label}
          </li>
        ))}
      </ul>
    </section>
  );
}
