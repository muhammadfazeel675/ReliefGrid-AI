import { useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import Alert from '../../components/Alert';
import MapView from '../../components/MapView';
import StatusBadge from '../../components/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { useLiveData } from '../../lib/hooks';
import { formatDateTime, INCIDENT_STATUSES, INCIDENT_STATUS_TONES, INCIDENT_TYPES, REMOTENESS, SEVERITIES, SEVERITY_COLORS, SEVERITY_TONES } from '../../lib/operations';
import { canAccess } from '../../lib/roles';
import { incidentPanels } from '../registry';

// Incident record. Status, score, assignments, notes and timeline are panels that their own
// features register (incidentPanels), so each can change without touching this page.
function Details({ incident }) {
  const rows = [
    ['Type', INCIDENT_TYPES[incident.type]],
    ['Location', incident.locationText],
    ['People affected', incident.affectedPopulation.toLocaleString()],
    ['Injuries reported', incident.injuriesReported ? 'Yes' : 'No'],
    ['Access to the area', REMOTENESS[incident.remoteness]],
    ['Created', formatDateTime(incident.createdAt)],
    ['Description', incident.description || 'None'],
  ];
  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
      <dl className="space-y-3 text-sm">
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt className="text-slate-600">{label}</dt>
            <dd className="whitespace-pre-line font-medium">{value}</dd>
          </div>
        ))}
      </dl>
      <MapView
        label="Incident location"
        follow
        markers={[{ id: incident.id, lat: incident.lat, lng: incident.lng, name: incident.name, color: SEVERITY_COLORS[incident.severity], letter: SEVERITIES[incident.severity][0] }]}
      />
    </div>
  );
}

export default function IncidentDetailPage() {
  const { incidentId } = useParams();
  const { user } = useAuth();
  const location = useLocation();
  const { data, error, reload } = useLiveData(`/incidents/${encodeURIComponent(incidentId)}`, {}, ['incidents']);
  const [tab, setTab] = useState('details');
  const panels = incidentPanels.filter((p) => canAccess(user.role, p.roles));
  const tabs = [{ id: 'details', title: 'Details', Component: Details }, ...panels.filter((p) => p.slot === 'tab')];

  if (!data) {
    if (!error) return <p role="status">Loading…</p>;
    return (
      <section className="py-16 text-center">
        <h1 className="text-2xl font-semibold">{error.status === 404 ? 'Incident not found' : 'This incident could not be loaded'}</h1>
        <p className="mt-2 text-slate-600">{error.status === 404 ? 'It does not exist, or it is not assigned to you.' : error.message}</p>
        <Link to="/incidents" className="btn-primary mt-6">
          Back to incidents
        </Link>
      </section>
    );
  }

  const { incident } = data;
  const Current = tabs.find((t) => t.id === tab).Component;
  return (
    <section>
      <Link to="/incidents" className="text-sm font-medium text-brand-700 underline">
        Back to incidents
      </Link>
      <p className="mt-3 text-sm text-slate-600">{incident.incidentId}</p>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold">{incident.name}</h1>
        <StatusBadge label={INCIDENT_STATUSES[incident.status]} tone={INCIDENT_STATUS_TONES[incident.status]} />
        <StatusBadge label={`${SEVERITIES[incident.severity]} severity`} tone={SEVERITY_TONES[incident.severity]} />
      </div>
      {location.state?.created && (
        <Alert type="success" className="mt-4">
          Incident created with the id {incident.incidentId}.
        </Alert>
      )}
      <div className="mt-6 grid grid-cols-[1fr_22rem] gap-6">
        <div className="min-w-0">
          <div role="tablist" aria-label="Incident sections" className="flex gap-2 border-b border-slate-300">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                id={`tab-${t.id}`}
                aria-selected={tab === t.id}
                aria-controls="incident-tab"
                onClick={() => setTab(t.id)}
                className={`-mb-px border-b-2 px-4 py-2 text-sm font-semibold ${tab === t.id ? 'border-brand-600 text-brand-700' : 'border-transparent text-slate-700 hover:text-slate-900'}`}
              >
                {t.title}
              </button>
            ))}
          </div>
          <div role="tabpanel" id="incident-tab" aria-labelledby={`tab-${tab}`} className="card mt-4">
            <Current incident={incident} reload={reload} />
          </div>
        </div>
        <div className="space-y-6">
          {panels
            .filter((p) => p.slot === 'side')
            .map(({ id, Component }) => (
              <Component key={id} incident={incident} reload={reload} />
            ))}
        </div>
      </div>
    </section>
  );
}
