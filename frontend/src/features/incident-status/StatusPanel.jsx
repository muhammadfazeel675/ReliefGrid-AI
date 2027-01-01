import { useState } from 'react';
import Alert from '../../components/Alert';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import { INCIDENT_STATUSES } from '../../lib/operations';
import { ADMIN_ROLES } from '../../lib/roles';

const ACTIONS = { active: 'Mark as Active', contained: 'Mark as Contained', resolved: 'Close incident (Resolved)' };

// Lifecycle steps and the one allowed next step (IM-03, S2-28).
export default function StatusPanel({ incident, reload }) {
  const { user } = useAuth();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const steps = Object.keys(INCIDENT_STATUSES);
  const position = steps.indexOf(incident.status);
  const next = incident.nextStatus;

  async function move() {
    // Closing cannot be undone, so it asks once more.
    if (next === 'resolved' && !confirming) {
      setConfirming(true);
      return;
    }
    setBusy(true);
    setError('');
    try {
      await api.patch(`/incidents/${incident.incidentId}/status`, { status: next });
    } catch (err) {
      setError(err.message);
    }
    setConfirming(false);
    await reload();
    setBusy(false);
  }

  return (
    <section className="card p-4" aria-labelledby="status-title">
      <h2 id="status-title" className="font-semibold">
        Status
      </h2>
      <ol className="mt-3 space-y-2 text-sm">
        {steps.map((s, i) => (
          <li key={s} aria-current={i === position ? 'step' : undefined} className={i === position ? 'font-semibold text-brand-700' : i < position ? 'text-slate-700' : 'text-slate-600'}>
            <span aria-hidden="true">{i < position ? '✔' : i === position ? '●' : '○'}</span> {INCIDENT_STATUSES[s]}
          </li>
        ))}
      </ol>
      {error && (
        <Alert type="error" className="mt-3">
          {error}
        </Alert>
      )}
      {ADMIN_ROLES.includes(user.role) && next && (
        <div className="mt-4 space-y-2">
          {confirming && <p className="text-sm">A resolved incident is archived and cannot be reopened.</p>}
          <button type="button" className={confirming ? 'btn-danger' : 'btn-primary'} onClick={move} disabled={busy}>
            {confirming ? 'Yes, close it' : ACTIONS[next]}
          </button>
          {confirming && (
            <button type="button" className="btn-secondary ml-2" onClick={() => setConfirming(false)}>
              Cancel
            </button>
          )}
        </div>
      )}
    </section>
  );
}
