import { useEffect, useState } from 'react';
import Alert from '../../components/Alert';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import { formatDateTime } from '../../lib/operations';
import { ADMIN_ROLES, ROLE_LABELS, ROLES } from '../../lib/roles';

// Incident team (IM-09, S2-9): several coordinators and warehouse managers can be added at
// once, and removed without closing the incident.
function PersonPicker({ incident, onAssign, onCancel }) {
  const [people, setPeople] = useState(null);
  const [chosen, setChosen] = useState([]);
  const [text, setText] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([ROLES.FIELD_COORDINATOR, ROLES.WAREHOUSE_MANAGER].map((role) => api.get('/users', { role, status: 'active' })))
      .then((lists) => setPeople(lists.flatMap((l) => l.users)))
      .catch((err) => setError(err.message));
  }, []);

  const assigned = new Set(incident.assignments.map((a) => a.userId));
  const shown = (people || []).filter((p) => !assigned.has(p.id) && `${p.name} ${ROLE_LABELS[p.role]}`.toLowerCase().includes(text.toLowerCase()));
  const toggle = (id) => setChosen((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]));

  return (
    <div className="mt-4 space-y-3">
      {error && <Alert type="error">{error}</Alert>}
      <input type="search" className="input" placeholder="Search people" aria-label="Search people" value={text} onChange={(e) => setText(e.target.value)} />
      <ul className="max-h-56 space-y-1 overflow-y-auto">
        {shown.map((p) => (
          <li key={p.id}>
            <label className="flex items-start gap-2 rounded px-1 py-1 text-sm hover:bg-slate-50">
              <input type="checkbox" checked={chosen.includes(p.id)} onChange={() => toggle(p.id)} className="mt-0.5 h-4 w-4" />
              <span>
                {p.name}
                <span className="block text-xs text-slate-600">{ROLE_LABELS[p.role]}</span>
              </span>
            </label>
          </li>
        ))}
      </ul>
      {people && !shown.length && <p className="text-sm text-slate-600">Nobody else to assign.</p>}
      <div className="flex gap-2">
        <button type="button" className="btn-primary" disabled={!chosen.length} onClick={() => onAssign(chosen)}>
          Assign{chosen.length ? ` (${chosen.length})` : ''}
        </button>
        <button type="button" className="btn-secondary" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </div>
  );
}

export default function AssignmentPanel({ incident, reload }) {
  const { user } = useAuth();
  const [picking, setPicking] = useState(false);
  const [error, setError] = useState('');
  const canEdit = ADMIN_ROLES.includes(user.role);

  async function run(action) {
    setError('');
    try {
      await action();
      setPicking(false);
    } catch (err) {
      setError(err.message);
    }
    reload();
  }

  return (
    <section className="card p-4" aria-labelledby="team-title">
      <h2 id="team-title" className="font-semibold">
        Assigned team
      </h2>
      {error && (
        <Alert type="error" className="mt-3">
          {error}
        </Alert>
      )}
      {!incident.assignments.length && <p className="mt-2 text-sm text-slate-600">Nobody is assigned yet.</p>}
      <ul className="mt-2 divide-y divide-slate-100 text-sm">
        {incident.assignments.map((a) => (
          <li key={a.userId} className="flex items-start justify-between gap-2 py-2">
            <span>
              <span className="font-medium">{a.name}</span>
              <span className="block text-xs text-slate-600">{ROLE_LABELS[a.role]}</span>
              <span className="block text-xs text-slate-600">
                By {a.assignedByName}, {formatDateTime(a.assignedAt)}
              </span>
            </span>
            {canEdit && (
              <button
                type="button"
                className="text-sm font-medium text-red-700 underline"
                aria-label={`Remove ${a.name}`}
                onClick={() => run(() => api.del(`/incidents/${incident.incidentId}/assignments/${a.userId}`))}
              >
                Remove
              </button>
            )}
          </li>
        ))}
      </ul>
      {canEdit &&
        incident.status !== 'resolved' &&
        (picking ? (
          <PersonPicker
            incident={incident}
            onCancel={() => setPicking(false)}
            onAssign={(userIds) => run(() => api.post(`/incidents/${incident.incidentId}/assignments`, { userIds }))}
          />
        ) : (
          <button type="button" className="btn-secondary mt-3" onClick={() => setPicking(true)}>
            Assign people
          </button>
        ))}
    </section>
  );
}
