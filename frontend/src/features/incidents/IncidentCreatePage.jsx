import { useNavigate } from 'react-router-dom';
import Alert from '../../components/Alert';
import FormField from '../../components/FormField';
import LocationPicker, { coordinates, pinRules } from '../../components/LocationPicker';
import SelectField from '../../components/SelectField';
import { api } from '../../lib/api';
import { useForm } from '../../lib/hooks';
import { INCIDENT_TYPES, REMOTENESS, SEVERITIES, toOptions } from '../../lib/operations';
import { rules } from '../../lib/validation';

// New incident form (IM-01, S2-3). The severity score is worked out when it is saved (IM-02).
const EMPTY = { type: '', locationText: '', lat: '', lng: '', description: '', severity: '', affectedPopulation: '', injuriesReported: false, remoteness: '' };
const schema = {
  type: [rules.required('Incident type')],
  severity: [rules.required('Severity')],
  locationText: [rules.required('Location'), rules.minLength('Location', 2)],
  lat: pinRules(true),
  affectedPopulation: [rules.required('People affected'), (v) => (/^\d+$/.test(v) ? '' : 'People affected must be a whole number')],
  remoteness: [rules.required('Access to the area')],
  description: [rules.maxLength('Description', 3000)],
};

export default function IncidentCreatePage() {
  const navigate = useNavigate();
  const form = useForm(EMPTY, schema, async (v) => {
    const { incident } = await api.post('/incidents', { ...v, ...coordinates(v), affectedPopulation: Number(v.affectedPopulation) });
    navigate(`/incidents/${incident.incidentId}`, { state: { created: true } });
  });

  return (
    <section>
      <h1 className="text-2xl font-semibold">New incident</h1>
      <p className="mt-1 text-slate-600">Every field except the description is required.</p>
      <form onSubmit={form.handleSubmit} noValidate className="card mt-6 grid grid-cols-2 gap-6" data-dirty={form.values !== EMPTY ? 'true' : 'false'}>
        <div className="space-y-4">
          {form.formError && <Alert type="error">{form.formError}</Alert>}
          <SelectField label="Incident type" required options={toOptions(INCIDENT_TYPES)} {...form.field('type')} />
          <SelectField label="Severity" required options={toOptions(SEVERITIES)} hint="Your own judgement. A score is also calculated from the details below." {...form.field('severity')} />
          <FormField label="Location" required maxLength={200} hint="Town, district or landmark" {...form.field('locationText')} />
          <FormField label="People affected (estimate)" required type="number" min={0} step={1} {...form.field('affectedPopulation')} />
          <label className="flex items-center gap-2 text-sm font-medium">
            <input type="checkbox" name="injuriesReported" checked={form.values.injuriesReported} onChange={form.update} className="h-4 w-4" />
            Injuries reported
          </label>
          <SelectField label="Access to the area" required options={toOptions(REMOTENESS)} {...form.field('remoteness')} />
          <FormField label="Description" as="textarea" rows={4} {...form.field('description')} />
          <div className="flex gap-3">
            <button type="submit" className="btn-primary" disabled={form.submitting}>
              {form.submitting ? 'Saving…' : 'Create incident'}
            </button>
            <button type="button" className="btn-secondary" onClick={() => navigate('/incidents')}>
              Cancel
            </button>
          </div>
        </div>
        <LocationPicker required lat={form.values.lat} lng={form.values.lng} onChange={(c) => form.set({ ...c, lat: c.lat ?? form.values.lat })} error={form.errors.lat || form.errors.lng} />
      </form>
    </section>
  );
}
