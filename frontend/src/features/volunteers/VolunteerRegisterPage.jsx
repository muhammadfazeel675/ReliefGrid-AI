import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Alert from '../../components/Alert';
import FormField from '../../components/FormField';
import PublicShell from '../../components/PublicShell';
import { api } from '../../lib/api';
import { useForm } from '../../lib/hooks';
import { rules } from '../../lib/validation';

// Volunteer registration (VS-01, S2-39). The password is chosen through the emailed link.
const EMPTY = { name: '', email: '', phone: '', organization: '', locationText: '', skills: [] };
const schema = {
  name: [rules.required('Full name'), rules.minLength('Full name', 2)],
  email: [rules.required('Email'), rules.email()],
  phone: [rules.required('Phone'), rules.phone(), rules.minLength('Phone', 7)],
  organization: [rules.required('Organization'), rules.minLength('Organization', 2)],
  locationText: [rules.required('Location'), rules.minLength('Location', 2)],
  skills: [(v) => (v.length ? '' : 'Select at least one skill')],
};

export default function VolunteerRegisterPage() {
  const [skills, setSkills] = useState([]);
  const [loadError, setLoadError] = useState('');
  const [done, setDone] = useState(null);
  const form = useForm(EMPTY, schema, async (v) => setDone(await api.post('/volunteers', { ...v, email: v.email.trim() })));

  useEffect(() => {
    api
      .get('/volunteers/skills')
      .then((d) => setSkills(d.skills))
      .catch((err) => setLoadError(err.message));
  }, []);

  function toggle(name) {
    const current = form.values.skills;
    form.set({ skills: current.includes(name) ? current.filter((s) => s !== name) : [...current, name] });
  }

  if (done) {
    return (
      <PublicShell title="Registration received">
        <Alert type={done.emailSent ? 'success' : 'warning'}>{done.message}</Alert>
        <Link to="/login" className="btn-secondary mt-6">
          Go to login
        </Link>
      </PublicShell>
    );
  }

  return (
    <PublicShell title="Register as a volunteer" subtitle="Coordinators use these details to match you with tasks.">
      <form onSubmit={form.handleSubmit} noValidate className="space-y-4">
        {(form.formError || loadError) && <Alert type="error">{form.formError || loadError}</Alert>}
        <FormField label="Full name" required autoComplete="name" maxLength={100} {...form.field('name')} />
        <FormField label="Email" required type="email" autoComplete="email" {...form.field('email')} />
        <FormField label="Phone" required type="tel" autoComplete="tel" maxLength={30} {...form.field('phone')} />
        <FormField label="Organization" required maxLength={150} hint="Your NGO, university or company. Write “Independent” if you have none." {...form.field('organization')} />
        <FormField label="Location" required maxLength={200} hint="City or district where you can help" {...form.field('locationText')} />
        <fieldset aria-describedby={form.errors.skills ? 'skills-error' : undefined}>
          <legend className="text-sm font-medium text-slate-800">
            Skills{' '}
            <span className="text-red-700" aria-hidden="true">
              *
            </span>
          </legend>
          <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {skills.map((s) => (
              <label key={s.id} className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={form.values.skills.includes(s.name)} onChange={() => toggle(s.name)} className="h-4 w-4" />
                {s.name}
              </label>
            ))}
          </div>
          {form.errors.skills && (
            <p id="skills-error" role="alert" className="mt-1 text-sm text-red-700">
              <span aria-hidden="true">⚠ </span>
              {form.errors.skills}
            </p>
          )}
        </fieldset>
        <button type="submit" className="btn-primary w-full" disabled={form.submitting}>
          {form.submitting ? 'Registering…' : 'Register'}
        </button>
      </form>
    </PublicShell>
  );
}
