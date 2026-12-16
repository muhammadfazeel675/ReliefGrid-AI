import { useState } from 'react';
import { Link } from 'react-router-dom';
import AuthShell from '../../components/AuthShell';
import Alert from '../../components/Alert';
import FormField from '../../components/FormField';
import { api } from '../../lib/api';
import { rules, validateForm } from '../../lib/validation';

// Reset request screen (AC-07, S1-28).
export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    const found = validateForm({ email }, { email: [rules.required('Email'), rules.email()] });
    setError(found.email || '');
    if (found.email) return;
    setSending(true);
    try {
      const res = await api.post('/password-reset/request', { email: email.trim() });
      setMessage(res.message);
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  }

  return (
    <AuthShell title="Forgot your password?" subtitle="Enter your email and we will send you a link to choose a new password.">
      {message ? (
        <>
          <Alert type="success">{message}</Alert>
          <Link to="/login" className="btn-primary mt-6 w-full">
            Back to login
          </Link>
        </>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <FormField label="Email" required type="email" name="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} error={error} autoFocus />
          <button type="submit" className="btn-primary w-full" disabled={sending}>
            {sending ? 'Sending…' : 'Send reset link'}
          </button>
          <p className="text-center text-sm">
            <Link to="/login" className="text-brand-700 underline">
              Back to login
            </Link>
          </p>
        </form>
      )}
    </AuthShell>
  );
}
