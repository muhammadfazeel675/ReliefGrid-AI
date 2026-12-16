import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import AuthShell from '../../components/AuthShell';
import Alert from '../../components/Alert';
import { api } from '../../lib/api';
import NewPasswordForm from '../verification/NewPasswordForm';

// New password screen (AC-07, S1-28). The link works once and expires after 24 hours.
export default function ResetPasswordPage() {
  const [params] = useSearchParams();
  const token = params.get('token');
  const navigate = useNavigate();
  const [state, setState] = useState({ status: token ? 'checking' : 'invalid', message: 'This reset link is not complete.' });

  useEffect(() => {
    if (!token) return;
    api
      .get(`/password-reset/${encodeURIComponent(token)}`)
      .then((d) => setState({ status: 'valid', email: d.email }))
      .catch((err) => setState({ status: 'invalid', message: err.message }));
  }, [token]);

  async function confirm(password) {
    const res = await api.post('/password-reset/confirm', { token, password });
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

  if (state.status === 'invalid') {
    return (
      <AuthShell title="Reset link not valid">
        <Alert type="error">{state.message}</Alert>
        <Link to="/forgot-password" className="btn-primary mt-6 w-full">
          Request a new link
        </Link>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Choose a new password" subtitle={`For ${state.email}. You cannot reuse a previous password.`}>
      <NewPasswordForm submitLabel="Change password" onSubmit={confirm} />
    </AuthShell>
  );
}
