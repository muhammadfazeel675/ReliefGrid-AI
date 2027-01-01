import { Link } from 'react-router-dom';
import Alert from '../../components/Alert';
import StatusBadge from '../../components/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { useLiveData } from '../../lib/hooks';
import { formatDateTime, INCIDENT_STATUSES, INCIDENT_STATUS_TONES, NEED_TYPES, REQUEST_STATUSES, REQUEST_STATUS_TONES, SEVERITIES, SEVERITY_TONES } from '../../lib/operations';
import { ROLES } from '../../lib/roles';

// What is assigned to the logged-in coordinator or warehouse manager (IM-09, RR-06). The API
// returns only their own incidents and requests.
function Tasks() {
  const { user } = useAuth();
  const isCoordinator = user.role === ROLES.FIELD_COORDINATOR;
  const incidents = useLiveData('/incidents', {}, ['incidents', 'notifications']);
  const requests = useLiveData(isCoordinator ? '/requests' : null, {}, ['requests', 'notifications']);
  const error = incidents.error || requests.error;

  return (
    <div className="space-y-6">
      {error && <Alert type="error">{error.message}</Alert>}
      <div>
        <h3 className="text-sm font-semibold text-slate-700">Incidents</h3>
        {incidents.data?.incidents.length === 0 && <p className="mt-2 text-sm text-slate-600">No open incidents are assigned to you.</p>}
        <ul className="divide-y divide-slate-100">
          {incidents.data?.incidents.map((i) => (
            <li key={i.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
              <Link to={`/incidents/${i.incidentId}`} className="font-medium text-brand-700 underline">
                {i.name}
              </Link>
              <span className="flex gap-2">
                <StatusBadge label={SEVERITIES[i.severity]} tone={SEVERITY_TONES[i.severity]} />
                <StatusBadge label={INCIDENT_STATUSES[i.status]} tone={INCIDENT_STATUS_TONES[i.status]} />
              </span>
            </li>
          ))}
        </ul>
      </div>
      {isCoordinator && (
        <div>
          <h3 className="text-sm font-semibold text-slate-700">Relief requests</h3>
          {requests.data?.requests.length === 0 && <p className="mt-2 text-sm text-slate-600">No relief requests are assigned to you.</p>}
          <ul className="divide-y divide-slate-100">
            {requests.data?.requests.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                <span>
                  <Link to={`/requests/${r.referenceNo}`} className="font-medium text-brand-700 underline">
                    {r.referenceNo}
                  </Link>{' '}
                  {NEED_TYPES[r.needType]}, {r.locationText}
                  <span className="block text-xs text-slate-600">{formatDateTime(r.submittedAt)}</span>
                </span>
                <StatusBadge label={REQUEST_STATUSES[r.status]} tone={REQUEST_STATUS_TONES[r.status]} />
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export function TaskWidget() {
  return <Tasks />;
}

export function MyTasksPage() {
  return (
    <section>
      <h1 className="text-2xl font-semibold">My tasks</h1>
      <div className="card mt-6">
        <Tasks />
      </div>
    </section>
  );
}
