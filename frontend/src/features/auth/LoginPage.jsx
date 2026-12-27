import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import AuthShell from '../../components/AuthShell';
import Alert from '../../components/Alert';
import FormField from '../../components/FormField';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import { rules, serverFieldErrors, validateForm } from '../../lib/validation';
import { OTP_STORAGE_KEY } from '../otp/OtpPage';

// Login page (AC-02, S1-14). After a correct password the user is sent to the OTP screen.
const schema = {
  email: [rules.required('Email'), rules.email()],
  password: [rules.required('Password')],
};

export default function LoginPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [values, setValues] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  if (user) return <Navigate to="/dashboard" replace />;

  const notice =
    location.state?.reason === 'inactivity'
      ? 'You were logged out after 30 minutes without activity. Please log in again.'
      : location.state?.message;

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
    setFormError(null);
    try {
      const res = await api.post('/auth/login', { email: values.email.trim(), password: values.password });
      const challenge = { challengeId: res.challengeId, email: res.email, expiresAt: res.expiresAt, from: location.state?.from };
      sessionStorage.setItem(OTP_STORAGE_KEY, JSON.stringify(challenge));
      navigate('/login/verify', { state: challenge });
    } catch (err) {
      setErrors(serverFieldErrors(err));
      setFormError(err);
      setValues((v) => ({ ...v, password: '' }));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthShell title="Log in" subtitle="Use the email address your administrator registered for you.">
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {notice && <Alert type="info">{notice}</Alert>}
        {formError && (
          <Alert type="error">
            {formError.message}
            {formError.code === 'EMAIL_NOT_VERIFIED' && (
              <>
                {' '}
                <Link to="/verify-email" className="font-semibold underline">
                  Resend the verification email
                </Link>
              </>
            )}
          </Alert>
        )}
        <FormField
          label="Email"
          required
          type="email"
          name="email"
          autoComplete="username"
          value={values.email}
          onChange={update}
          error={errors.email}
          autoFocus
        />
        <FormField
          label="Password"
          required
          type="password"
          name="password"
          autoComplete="current-password"
          value={values.password}
          onChange={update}
          error={errors.password}
        />
        <button type="submit" className="btn-primary w-full" disabled={submitting}>
          {submitting ? 'Checking…' : 'Log in'}
        </button>
        <p className="text-center text-sm">
          <Link to="/forgot-password" className="text-brand-700 underline">
            Forgot your password?
          </Link>
        </p>
        <p className="border-t border-slate-200 pt-4 text-center text-sm">
          <Link to="/request-help" className="text-brand-700 underline">
            Request relief
          </Link>
          <span aria-hidden="true"> · </span>
          <Link to="/volunteer/register" className="text-brand-700 underline">
            Register as a volunteer
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}
