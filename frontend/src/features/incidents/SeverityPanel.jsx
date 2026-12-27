import { useState } from 'react';
import Alert from '../../components/Alert';
import FormField from '../../components/FormField';
import SelectField from '../../components/SelectField';
import StatusBadge from '../../components/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import { useForm } from '../../lib/hooks';
import { formatDateTime, SEVERITIES, SEVERITY_TONES, toOptions } from '../../lib/operations';
import { ADMIN_ROLES, ROLES } from '../../lib/roles';
import { rules } from '../../lib/validation';

const schema = { level: [rules.required('New level')], reason: [rules.required('Reason'), rules.minLength('Reason', 3)] };

function ChangeForm({ incident, reload, onDone }) {
  const form = useForm({ level: '', reason: '' }, schema, async (v) => {
    await api.patch(`/incidents/${incident.incidentId}/severity`, v);
    onDone();
    reload();
  });
  return (
    <form onSubmit={form.handleSubmit} noValidate className="mt-4 space-y-3">
      {form.formError && <Alert type="error">{form.formError}</Alert>}
      <SelectField label="New level" required options={toOptions(SEVERITIES).filter((o) => o.value !== incident.score.level)} {...form.field('level')} />
      <FormField label="Reason" required maxLength={500} {...form.field('reason')} />
      <div className="flex gap-2">
        <button type="submit" className="btn-primary" disabled={form.submitting}>
          Save
        </button>
        <button type="button" className="btn-secondary" onClick={onDone}>
          Cancel
        </button>
      </div>
    </form>
  );
}

// Severity score with the factors behind it, and a manual change with a reason (IM-02, S2-5).
export default function SeverityPanel({ incident, reload }) {
  const { user } = useAuth();
  const [editing, setEditing] = useState(false);
  const { score } = incident;
  return (
    <section className="card p-4" aria-labelledby="score-title">
      <h2 id="score-title" className="font-semibold">
        Severity score
      </h2>
      <p className="mt-2 flex items-center gap-3">
        <span className="text-2xl font-semibold">
          {score.value}
          <span className="text-sm font-normal text-slate-600"> / 100</span>
        </span>
        <StatusBadge label={SEVERITIES[score.level]} tone={SEVERITY_TONES[score.level]} />
      </p>
      <ul className="mt-3 space-y-1 text-sm">
        {score.factors.map((f) => (
          <li key={f.label} className="flex justify-between gap-3">
            <span>{f.label}</span>
            <span className="font-medium">+{f.points}</span>
          </li>
        ))}
      </ul>
      {score.override && (
        <p className="mt-3 rounded-md bg-amber-50 p-2 text-sm text-amber-900">
          Changed from {SEVERITIES[score.computedLevel]} by {score.override.byName} on {formatDateTime(score.override.at)}. Reason: {score.override.reason}
        </p>
      )}
      {[...ADMIN_ROLES, ROLES.FIELD_COORDINATOR].includes(user.role) &&
        (editing ? (
          <ChangeForm incident={incident} reload={reload} onDone={() => setEditing(false)} />
        ) : (
          <button type="button" className="btn-secondary mt-4" onClick={() => setEditing(true)}>
            Change level
          </button>
        ))}
    </section>
  );
}
