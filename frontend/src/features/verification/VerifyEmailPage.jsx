import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import AuthShell from '../../components/AuthShell';
import Alert from '../../components/Alert';
import FormField from '../../components/FormField';
import { api } from '../../lib/api';
import { rules, validateForm } from '../../lib/validation';
import NewPasswordForm from './NewPasswordForm';

// Verification landing page (AC-03, S1-26): checks the emailed link, lets the user choose a
// password to activate the account, and offers a new link if this one is missing or expired.
function ResendForm({ intro }) {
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
      const res = await api.post('/verification/resend', { email: email.trim() });
      setMessage(res.message);
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {intro}
      {message && <Alert type="success">{message}</Alert>}
      <FormField label="Email" required type="email" name="email" value={email} onChange={(e) => setEmail(e.target.value)} error={error} />
      <button type="submit" className="btn-primary w-full" disabled={sending}>
        {sending ? 'Sending…' : 'Send a new link'}
      </button>
      <p className="text-center text-sm">
        <Link to="/login" className="text-brand-700 underline">
          Back to login
        </Link>
      </p>
    </form>
  );
}

export default function VerifyEmailPage() {
  const [params] = useSearchParams();
  const token = params.get('token');
  const navigate = useNavigate();
  const [state, setState] = useState({ status: token ? 'checking' : 'resend' });

  useEffect(() => {
    if (!token) return;
    api
      .get(`/verification/${encodeURIComponent(token)}`)
      .then((d) => setState({ status: 'valid', name: d.name, email: d.email }))
      .catch((err) => setState({ status: 'invalid', message: err.message }));
  }, [token]);

  async function activate(password) {
    const res = await api.post('/verification/activate', { token, password });
    navigate('/login', { replace: true, state: { message: res.message } });
  }

  if (state.status === 'checking') {
    return (
      <AuthShell title="Checking your link">
        <p role="status" className="text-slate-600">
          One moment…
        </p>
      </AuthShell>
    );
  }

  if (state.status === 'valid') {
    return (
      <AuthShell title="Activate your account" subtitle={`Welcome, ${state.name}. Choose a password for ${state.email}.`}>
        <NewPasswordForm submitLabel="Activate account" onSubmit={activate} />
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Verify your email" subtitle="Enter your email address and we will send you a new verification link.">
      <ResendForm intro={state.status === 'invalid' ? <Alert type="error">{state.message}</Alert> : null} />
    </AuthShell>
  );
}
