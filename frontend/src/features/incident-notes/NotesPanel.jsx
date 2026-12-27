import Alert from '../../components/Alert';
import FormField from '../../components/FormField';
import { api } from '../../lib/api';
import { useForm, useLiveData } from '../../lib/hooks';
import { formatDateTime } from '../../lib/operations';

const schema = { text: [(v) => (v.trim() ? '' : 'Note cannot be empty')] };

// Notes thread (IM-04, S2-44). New notes from other people appear by themselves.
export default function NotesPanel({ incident }) {
  const path = `/incidents/${incident.incidentId}/notes`;
  const { data, error, reload } = useLiveData(path, {}, ['incidents']);
  const form = useForm({ text: '' }, schema, async (v) => {
    await api.post(path, v);
    form.setValues({ text: '' });
    await reload();
  });

  return (
    <div>
      <form onSubmit={form.handleSubmit} noValidate className="space-y-3" data-dirty={form.values.text ? 'true' : 'false'}>
        {form.formError && !form.errors.text && <Alert type="error">{form.formError}</Alert>}
        <FormField label="Add a note" as="textarea" rows={3} maxLength={2000} hint="Notes cannot be edited or deleted after you add them." {...form.field('text')} />
        <button type="submit" className="btn-primary" disabled={form.submitting}>
          Add note
        </button>
      </form>
      {error && (
        <Alert type="error" className="mt-4">
          {error.message}
        </Alert>
      )}
      {data && !data.notes.length && <p className="mt-6 text-sm text-slate-600">No notes yet.</p>}
      <ul aria-label="Notes" className="mt-6 space-y-3">
        {data?.notes.map((n) => (
          <li key={n.id} className="rounded-md border border-slate-200 p-3">
            <p className="whitespace-pre-line text-sm">{n.text}</p>
            <p className="mt-2 text-xs text-slate-600">
              <span className="font-semibold">{n.authorName}</span> · {n.authorRole} · <time dateTime={n.createdAt}>{formatDateTime(n.createdAt)}</time>
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
