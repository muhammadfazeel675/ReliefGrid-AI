import { useState } from 'react';
import Alert from '../../components/Alert';
import FormField from '../../components/FormField';
import StatusBadge from '../../components/StatusBadge';
import { api } from '../../lib/api';
import { useForm, useLiveData } from '../../lib/hooks';
import { rules } from '../../lib/validation';

// Skills offered on the volunteer form (VS-01). Hidden skills stay on existing profiles.
export default function SkillsPage() {
  const { data, error, reload } = useLiveData('/volunteers/skills/all');
  const [saveError, setSaveError] = useState('');
  const form = useForm({ name: '' }, { name: [rules.required('Skill'), rules.minLength('Skill', 2)] }, async (v) => {
    await api.post('/volunteers/skills', v);
    form.setValues({ name: '' });
    await reload();
  });

  async function setActive(skill) {
    setSaveError('');
    try {
      await api.patch(`/volunteers/skills/${skill.id}`, { active: !skill.active });
    } catch (err) {
      setSaveError(err.message);
    }
    reload();
  }

  return (
    <section className="max-w-2xl">
      <h1 className="text-2xl font-semibold">Volunteer skills</h1>
      <p className="mt-1 text-slate-600">Volunteers choose from this list when they register.</p>
      <div className="card mt-6 space-y-4">
        {(error || saveError || form.formError) && <Alert type="error">{error?.message || saveError || form.formError}</Alert>}
        <form onSubmit={form.handleSubmit} noValidate className="flex items-end gap-3">
          <div className="flex-1">
            <FormField label="New skill" maxLength={50} {...form.field('name')} />
          </div>
          <button type="submit" className="btn-primary" disabled={form.submitting}>
            Add skill
          </button>
        </form>
        <ul className="divide-y divide-slate-100">
          {data?.skills.map((s) => (
            <li key={s.id} className="flex items-center justify-between py-2 text-sm">
              <span className="flex items-center gap-3">
                {s.name}
                {!s.active && <StatusBadge label="Hidden" tone="neutral" />}
              </span>
              <button type="button" className="font-medium text-brand-700 underline" onClick={() => setActive(s)} aria-label={`${s.active ? 'Hide' : 'Show'} ${s.name}`}>
                {s.active ? 'Hide' : 'Show'}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
