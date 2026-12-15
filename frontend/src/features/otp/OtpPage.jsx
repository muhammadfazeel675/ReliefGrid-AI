import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import AuthShell from '../../components/AuthShell';
import Alert from '../../components/Alert';
import FormField from '../../components/FormField';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';

// OTP entry screen (AC-04, S1-10). The login page stores the challenge in sessionStorage
// so a page reload does not lose it.
export const OTP_STORAGE_KEY = 'rg-otp-challenge';
const DEAD_ENDS = ['OTP_LOCKED', 'OTP_EXPIRED', 'OTP_INVALID_SESSION'];

function loadChallenge(state) {
  if (state?.challengeId) return state;
  try {
    return JSON.parse(sessionStorage.getItem(OTP_STORAGE_KEY) || 'null');
  } catch {
    return null;
  }
}

function useCountdown(until) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  return until ? Math.max(0, new Date(until).getTime() - now) : 0;
}

export default function OtpPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { setUser } = useAuth();
  const challenge = loadChallenge(location.state);
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [deadEnd, setDeadEnd] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const remainingMs = useCountdown(challenge?.expiresAt);

  if (!challenge) {
    return (
      <AuthShell title="Enter your login code">
        <Alert type="warning">Your login session was not found. Please log in again to get a new code.</Alert>
        <Link to="/login" className="btn-primary mt-6 w-full">
          Back to login
        </Link>
      </AuthShell>
    );
  }

  const expired = remainingMs === 0;
  const minutes = Math.floor(remainingMs / 60000);
  const seconds = String(Math.floor((remainingMs % 60000) / 1000)).padStart(2, '0');

  async function handleSubmit(e) {
    e.preventDefault();
    if (!/^\d{6}$/.test(code)) {
      setError('Enter the six-digit code from your email');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const { user } = await api.post('/auth/otp/verify', { challengeId: challenge.challengeId, code });
      sessionStorage.removeItem(OTP_STORAGE_KEY);
      setUser(user);
      navigate(challenge.from || '/dashboard', { replace: true });
    } catch (err) {
      setError(err.message);
      if (DEAD_ENDS.includes(err.code)) {
        sessionStorage.removeItem(OTP_STORAGE_KEY);
        setDeadEnd(true);
      }
      setCode('');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthShell title="Enter your login code" subtitle={`We sent a six-digit code to ${challenge.email}.`}>
      {deadEnd || expired ? (
        <>
          <Alert type="error">{error || 'This code has expired. Please log in again to get a new one.'}</Alert>
          <Link to="/login" className="btn-primary mt-6 w-full">
            Back to login
          </Link>
        </>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {error && <Alert type="error">{error}</Alert>}
          <FormField
            label="Six-digit code"
            required
            name="code"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            inputMode="numeric"
            autoComplete="one-time-code"
            autoFocus
            maxLength={6}
            className="input text-center font-mono text-2xl tracking-[0.5em]"
            hint={`The code expires in ${minutes}:${seconds}. You have three attempts.`}
          />
          <button type="submit" className="btn-primary w-full" disabled={submitting}>
            {submitting ? 'Checking…' : 'Verify and continue'}
          </button>
          <p className="text-center text-sm">
            <Link to="/login" className="text-brand-700 underline">
              Use a different account
            </Link>
          </p>
        </form>
      )}
    </AuthShell>
  );
}
