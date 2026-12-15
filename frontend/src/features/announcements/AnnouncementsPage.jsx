import { useCallback, useEffect, useState } from 'react';
import Alert from '../../components/Alert';
import FormField from '../../components/FormField';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import { ADMIN_ROLES } from '../../lib/roles';
import { rules, serverFieldErrors, validateForm } from '../../lib/validation';
import AnnouncementList from './AnnouncementList';

// Announcement form and archive (RA-05, S1-47). Only NGO and system administrators see the form.
const EMPTY = { title: '', body: '', expiresAt: '' };
const schema = {
  title: [rules.required('Title'), rules.minLength('Title', 3), rules.maxLength('Title', 150)],
  body: [rules.required('Message'), rules.minLength('Message', 3), rules.maxLength('Message', 5000)],
  expiresAt: [(v) => (!v || new Date(v) > new Date() ? '' : 'The expiry date must be in the future')],
};

export default function AnnouncementsPage() {
  const { user } = useAuth();
  const canPost = ADMIN_ROLES.includes(user.role);
  const [archived, setArchived] = useState(false);
  const [items, setItems] = useState([]);
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState(null);
  const [posting, setPosting] = useState(false);

  const load = useCallback(async () => {
    const d = await api.get('/announcements', { archived });
    setItems(d.announcements);
  }, [archived]);

  useEffect(() => {
    load().catch((err) => setMessage({ type: 'error', text: err.message }));
  }, [load]);

  function update(e) {
    setValues((v) => ({ ...v, [e.target.name]: e.target.value }));
    setErrors((er) => ({ ...er, [e.target.name]: '' }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const found = validateForm(values, schema);
    setErrors(found);
    if (Object.keys(found).length) return;
    setPosting(true);
    try {
      await api.post('/announcements', {
        title: values.title,
        body: values.body,
        // An expiry date means the end of that day.
        expiresAt: values.expiresAt ? new Date(`${values.expiresAt}T23:59:59`).toISOString() : undefined,
      });
      setValues(EMPTY);
      setMessage({ type: 'success', text: 'Announcement posted. It now appears on every dashboard.' });
      if (!archived) await load();
    } catch (err) {
      setErrors(serverFieldErrors(err));
      setMessage({ type: 'error', text: err.message });
    } finally {
      setPosting(false);
    }
  }

  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);

  return (
    <section className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_24rem]">
      <div>
        <div className="flex items-end justify-between">
          <h1 className="text-2xl font-semibold">{archived ? 'Announcement archive' : 'Announcements'}</h1>
          <button type="button" className="btn-secondary" onClick={() => setArchived((a) => !a)} aria-pressed={archived}>
            {archived ? 'Show current' : 'Show archive'}
          </button>
        </div>
        <div className="card mt-6">
          <AnnouncementList items={items} archived={archived} empty={archived ? 'The archive is empty.' : 'No announcements right now.'} />
        </div>
      </div>
      {canPost && (
        <form onSubmit={handleSubmit} noValidate data-dirty={values.title || values.body ? 'true' : 'false'} className="card space-y-4 self-start">
          <h2 className="text-lg font-semibold">Post an announcement</h2>
          {message && <Alert type={message.type}>{message.text}</Alert>}
          <FormField label="Title" required name="title" value={values.title} onChange={update} error={errors.title} maxLength={150} />
          <FormField label="Message" required as="textarea" rows={5} name="body" value={values.body} onChange={update} error={errors.body} />
          <FormField
            label="Expiry date"
            type="date"
            name="expiresAt"
            min={tomorrow}
            value={values.expiresAt}
            onChange={update}
            error={errors.expiresAt}
            hint="Optional. After this date the announcement moves to the archive."
          />
          <button type="submit" className="btn-primary w-full" disabled={posting}>
            {posting ? 'Posting…' : 'Post announcement'}
          </button>
        </form>
      )}
    </section>
  );
}
