import { useState } from 'react';
import Alert from '../../components/Alert';
import FormField from '../../components/FormField';
import { api } from '../../lib/api';
import { ALL_ROLES, ROLE_LABELS } from '../../lib/roles';
import { rules, serverFieldErrors, validateForm } from '../../lib/validation';

// Admin account creation (AC-01, S1-6). The new user receives a verification email and sets
// their own password, so the administrator never handles it.
const EMPTY = { name: '', email: '', role: '', organization: '', phone: '' };

const schema = {
  name: [rules.required('Name'), rules.minLength('Name', 2), rules.maxLength('Name', 100)],
  email: [rules.required('Email'), rules.email()],
  role: [rules.required('Role')],
  organization: [rules.required('Organization'), rules.minLength('Organization', 2)],
  phone: [rules.phone()],
};

export default function CreateAccountPage() {
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [result, setResult] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const dirty = Object.values(values).some(Boolean);

  function update(e) {
    setValues((v) => ({ ...v, [e.target.name]: e.target.value }));
    setErrors((er) => ({ ...er, [e.target.name]: '' }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const found = validateForm(values, schema);
    setErrors(found);
    if (Object.keys(found).length) return;
    setSubmitting(true);
    setResult(null);
    try {
      const { user } = await api.post('/users', { ...values, phone: values.phone || undefined });
      setResult({ type: 'success', text: `Account created for ${user.name}. A verification email has been sent to ${user.email}.` });
      setValues(EMPTY);
    } catch (err) {
      setErrors(serverFieldErrors(err));
      setResult({ type: 'error', text: err.message });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="max-w-2xl">
      <h1 className="text-2xl font-semibold">Create account</h1>
      <p className="mt-1 text-slate-600">The role decides which modules the person can see. They confirm their email and choose a password themselves.</p>
      <form onSubmit={handleSubmit} noValidate data-dirty={dirty ? 'true' : 'false'} className="card mt-6 space-y-4">
        {result && <Alert type={result.type}>{result.text}</Alert>}
        <div className="grid grid-cols-2 gap-4">
          <FormField label="Full name" required name="name" value={values.name} onChange={update} error={errors.name} autoComplete="off" />
          <FormField label="Email" required type="email" name="email" value={values.email} onChange={update} error={errors.email} autoComplete="off" />
          <FormField label="Role" required error={errors.role}>
            {(a11y) => (
              <select {...a11y} name="role" value={values.role} onChange={update} className="input">
                <option value="">Select a role</option>
                {ALL_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {ROLE_LABELS[r]}
                  </option>
                ))}
              </select>
            )}
          </FormField>
          <FormField label="Organization" required name="organization" value={values.organization} onChange={update} error={errors.organization} />
          <FormField label="Phone" name="phone" value={values.phone} onChange={update} error={errors.phone} hint="Optional" />
        </div>
        <div className="flex justify-end gap-3">
          <button type="button" className="btn-secondary" onClick={() => setValues(EMPTY)} disabled={!dirty || submitting}>
            Clear
          </button>
          <button type="submit" className="btn-primary" disabled={submitting}>
            {submitting ? 'Creating…' : 'Create account'}
          </button>
        </div>
      </form>
    </section>
  );
}
