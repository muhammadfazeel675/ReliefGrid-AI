import { useState } from 'react';
import Alert from '../../components/Alert';
import FormField from '../../components/FormField';
import { rules, serverFieldErrors, validateForm } from '../../lib/validation';
import PasswordChecklist from './PasswordChecklist';

// Choose-a-password form shared by account activation and password reset.
const schema = {
  password: [rules.required('Password'), rules.password()],
  confirm: [rules.required('Confirm password'), rules.matches('password', 'The passwords do not match')],
};

export default function NewPasswordForm({ submitLabel, onSubmit }) {
  const [values, setValues] = useState({ password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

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
    setFormError('');
    try {
      await onSubmit(values.password);
    } catch (err) {
      setErrors(serverFieldErrors(err));
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {formError && <Alert type="error">{formError}</Alert>}
      <FormField
        label="New password"
        required
        type="password"
        name="password"
        autoComplete="new-password"
        value={values.password}
        onChange={update}
        error={errors.password}
        autoFocus
      />
      <PasswordChecklist value={values.password} />
      <FormField
        label="Confirm password"
        required
        type="password"
        name="confirm"
        autoComplete="new-password"
        value={values.confirm}
        onChange={update}
        error={errors.confirm}
      />
      <button type="submit" className="btn-primary w-full" disabled={submitting}>
        {submitting ? 'Saving…' : submitLabel}
      </button>
    </form>
  );
}
