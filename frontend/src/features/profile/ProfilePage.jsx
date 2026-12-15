import { useEffect, useState } from 'react';
import Alert from '../../components/Alert';
import FormField from '../../components/FormField';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import { ROLE_LABELS } from '../../lib/roles';
import { rules, serverFieldErrors, validateForm } from '../../lib/validation';

// Profile edit form (AC-08, S1-37). Email and role are shown but cannot be changed here.
const schema = {
  name: [rules.required('Name'), rules.minLength('Name', 2), rules.maxLength('Name', 100)],
  organization: [rules.required('Organization'), rules.minLength('Organization', 2)],
  phone: [rules.phone()],
};

export default function ProfilePage() {
  const { setUser, user: sessionUser } = useAuth();
  const [profile, setProfile] = useState(null);
  const [values, setValues] = useState({ name: '', organization: '', phone: '' });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api
      .get('/profile')
      .then(({ user }) => {
        setProfile(user);
        setValues({ name: user.name, organization: user.organization, phone: user.phone || '' });
      })
      .catch((err) => setMessage({ type: 'error', text: err.message }));
  }, []);

  const dirty = profile && (values.name !== profile.name || values.organization !== profile.organization || values.phone !== (profile.phone || ''));

  function update(e) {
    setValues((v) => ({ ...v, [e.target.name]: e.target.value }));
    setErrors((er) => ({ ...er, [e.target.name]: '' }));
    setMessage(null);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const found = validateForm(values, schema);
    setErrors(found);
    if (Object.keys(found).length) return;
    setSaving(true);
    try {
      const { user } = await api.patch('/profile', values);
      setProfile(user);
      setUser((u) => ({ ...u, name: user.name, organization: user.organization, phone: user.phone }));
      setMessage({ type: 'success', text: 'Your profile has been saved.' });
    } catch (err) {
      setErrors(serverFieldErrors(err));
      setMessage({ type: 'error', text: err.message });
    } finally {
      setSaving(false);
    }
  }

  if (!profile) {
    return message ? <Alert type="error">{message.text}</Alert> : <p role="status">Loading…</p>;
  }

  return (
    <section className="max-w-2xl">
      <h1 className="text-2xl font-semibold">My profile</h1>
      <form onSubmit={handleSubmit} noValidate data-dirty={dirty ? 'true' : 'false'} className="card mt-6 space-y-4">
        {message && <Alert type={message.type}>{message.text}</Alert>}
        <div className="grid grid-cols-2 gap-4">
          <FormField label="Full name" required name="name" value={values.name} onChange={update} error={errors.name} autoComplete="name" />
          <FormField label="Organization" required name="organization" value={values.organization} onChange={update} error={errors.organization} />
          <FormField label="Phone" name="phone" value={values.phone} onChange={update} error={errors.phone} autoComplete="tel" />
          <FormField label="Email" name="email" value={profile.email} readOnly disabled hint="Only a system administrator can change your email." />
          <FormField
            label="Role"
            name="role"
            value={ROLE_LABELS[sessionUser.role] || sessionUser.role}
            readOnly
            disabled
            hint="Only a system administrator can change your role."
          />
        </div>
        <div className="flex justify-end gap-3">
          <button
            type="button"
            className="btn-secondary"
            disabled={!dirty || saving}
            onClick={() => setValues({ name: profile.name, organization: profile.organization, phone: profile.phone || '' })}
          >
            Discard changes
          </button>
          <button type="submit" className="btn-primary" disabled={!dirty || saving}>
            {saving ? 'Saving…' : 'Save changes'}
          </button>
        </div>
      </form>
    </section>
  );
}
