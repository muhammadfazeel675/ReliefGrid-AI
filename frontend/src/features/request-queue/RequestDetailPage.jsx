import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Alert from '../../components/Alert';
import FormField from '../../components/FormField';
import MapView from '../../components/MapView';
import StatusBadge from '../../components/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import { useForm, useLiveData } from '../../lib/hooks';
import { formatDateTime, NEED_TYPES, REQUEST_STATUSES, REQUEST_STATUS_TONES, SEVERITIES, SEVERITY_TONES } from '../../lib/operations';
import { ADMIN_ROLES } from '../../lib/roles';
import AssignDialog from './AssignDialog';

// Relief request record (RR-10, S2-35). Everything is read-only except the assignment control
// and the coordinator notes.
function Card({ title, children }) {
  return (
    <section className="card p-5">
      <h2 className="mb-3 font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function Facts({ rows }) {
  return (
    <dl className="grid grid-cols-2 gap-3 text-sm">
      {rows.map(([label, value, wide]) => (
        <div key={label} className={wide ? 'col-span-2' : ''}>
          <dt className="text-slate-600">{label}</dt>
          <dd className="whitespace-pre-line font-medium">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Assignment({ request, reload }) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  const canEdit = ADMIN_ROLES.includes(user.role);

  async function verify() {
    setError('');
    try {
      await api.patch(`/requests/${request.referenceNo}/verify`);
    } catch (err) {
      setError(err.message);
    }
    reload();
  }

  return (
    <Card title="Assignment">
      {error && <Alert type="error">{error}</Alert>}
      <p className="text-sm">
        {request.assignedTo ? (
          <>
            Assigned to <strong>{request.assignedTo.name}</strong>
          </>
        ) : request.verified ? (
          'Verified, waiting for a coordinator.'
        ) : (
          'Not verified yet. Check that the request is genuine before assigning it.'
        )}
      </p>
      {request.verified && (
        <p className="mt-1 text-xs text-slate-600">
          Verified by {request.verifiedByName}, {formatDateTime(request.verifiedAt)}
        </p>
      )}
      {canEdit && !request.assignedTo && (
        <button type="button" className="btn-primary mt-3" onClick={request.verified ? () => setOpen(true) : verify}>
          {request.verified ? 'Assign' : 'Mark as verified'}
        </button>
      )}
      {request.assignments.length > 0 && (
        <>
          <h3 className="mt-4 text-sm font-semibold">Assignment history</h3>
          <ul className="mt-1 space-y-1 text-sm">
            {request.assignments.map((a) => (
              <li key={a.at}>
                {a.coordinatorName}, by {a.assignedByName}, {formatDateTime(a.at)}
              </li>
            ))}
          </ul>
        </>
      )}
      {open && (
        <AssignDialog
          request={request}
          onClose={() => setOpen(false)}
          onAssigned={() => {
            setOpen(false);
            reload();
          }}
        />
      )}
    </Card>
  );
}

function Notes({ request, reload }) {
  const form = useForm({ text: '' }, { text: [(v) => (v.trim() ? '' : 'Note cannot be empty')] }, async (v) => {
    await api.post(`/requests/${request.referenceNo}/notes`, v);
    form.setValues({ text: '' });
    await reload();
  });
  return (
    <Card title="Coordinator notes">
      <ul className="mb-4 space-y-3 text-sm">
        {request.notes.map((n) => (
          <li key={n.at} className="rounded-md bg-slate-50 p-3">
            <p className="whitespace-pre-line">{n.text}</p>
            <p className="mt-1 text-xs text-slate-600">
              {n.authorName} · {n.authorRole} · {formatDateTime(n.at)}
            </p>
          </li>
        ))}
      </ul>
      <form onSubmit={form.handleSubmit} noValidate className="space-y-3" data-dirty={form.values.text ? 'true' : 'false'}>
        {form.formError && !form.errors.text && <Alert type="error">{form.formError}</Alert>}
        <FormField label="Add a note" as="textarea" rows={2} maxLength={2000} {...form.field('text')} />
        <button type="submit" className="btn-secondary" disabled={form.submitting}>
          Add note
        </button>
      </form>
    </Card>
  );
}

export default function RequestDetailPage() {
  const { referenceNo } = useParams();
  const { user } = useAuth();
  const { data, error, reload } = useLiveData(`/requests/${encodeURIComponent(referenceNo)}`, {}, ['requests']);
  const back = ADMIN_ROLES.includes(user.role) ? { to: '/requests', label: 'Back to the queue' } : { to: '/my-tasks', label: 'Back to my tasks' };

  if (!data) {
    if (!error) return <p role="status">Loading…</p>;
    return (
      <section className="py-16 text-center">
        <h1 className="text-2xl font-semibold">{error.status === 404 ? 'Request not found' : 'This request could not be loaded'}</h1>
        <p className="mt-2 text-slate-600">{error.status === 404 ? `There is no request ${referenceNo}, or it is not assigned to you.` : error.message}</p>
        <Link to={back.to} className="btn-primary mt-6">
          {back.label}
        </Link>
      </section>
    );
  }

  const { request } = data;
  return (
    <section>
      <Link to={back.to} className="text-sm font-medium text-brand-700 underline">
        {back.label}
      </Link>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold">{request.referenceNo}</h1>
        <StatusBadge label={REQUEST_STATUSES[request.status]} tone={REQUEST_STATUS_TONES[request.status]} />
        <StatusBadge label={`${SEVERITIES[request.urgency]} urgency`} tone={SEVERITY_TONES[request.urgency]} />
      </div>
      <div className="mt-6 grid grid-cols-[1fr_22rem] gap-6">
        <div className="min-w-0 space-y-6">
          <Card title="Submission">
            <Facts
              rows={[
                ['Submitted', formatDateTime(request.submittedAt)],
                ['Name', request.submitterName || 'Not given'],
                ['Household size', request.householdSize],
                ['Main need', NEED_TYPES[request.needType]],
                ['Location', request.locationText, true],
                ['Need description', request.needDescription, true],
              ]}
            />
            <p className="mt-3 text-sm">
              <span className="block text-slate-600">Linked incident</span>
              {request.incident ? (
                ADMIN_ROLES.includes(user.role) ? (
                  <Link to={`/incidents/${request.incident.incidentId}`} className="font-medium text-brand-700 underline">
                    {request.incident.name} ({request.incident.incidentId})
                  </Link>
                ) : (
                  <span className="font-medium">
                    {request.incident.name} ({request.incident.incidentId})
                  </span>
                )
              ) : (
                <span className="font-medium">None near this location</span>
              )}
            </p>
            <div className="mt-4">
              {request.lat !== undefined ? (
                <MapView label="Request location" follow markers={[{ id: request.id, lat: request.lat, lng: request.lng, name: request.locationText }]} className="h-64" />
              ) : (
                <p className="text-sm text-slate-600">No map pin was given.</p>
              )}
            </div>
          </Card>
          <Notes request={request} reload={reload} />
        </div>
        <div className="space-y-6">
          <Assignment request={request} reload={reload} />
          <Card title="Status timeline">
            <ol className="space-y-2 text-sm">
              {request.statusHistory.map((s) => (
                <li key={`${s.status}-${s.at}`}>
                  <span className="font-medium">{REQUEST_STATUSES[s.status]}</span>
                  <span className="block text-xs text-slate-600">
                    {s.byName}, {formatDateTime(s.at)}
                  </span>
                </li>
              ))}
            </ol>
          </Card>
          <Card title="AI results">
            <Facts
              rows={[
                ['Classification', request.classification?.label || 'Not available yet'],
                ['Confidence', request.classification?.confidence ?? 'Not available yet'],
                ['Duplicate check', request.duplicateFlag ?? 'Not available yet'],
                ['Priority score', request.priorityScore ?? 'Not available yet'],
              ]}
            />
            <p className="mt-3 text-xs text-slate-600">These are filled in once the AI features are added in a later sprint.</p>
          </Card>
        </div>
      </div>
    </section>
  );
}
