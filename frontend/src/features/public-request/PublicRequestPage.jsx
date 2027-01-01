import { useState } from 'react';
import Alert from '../../components/Alert';
import FormField from '../../components/FormField';
import LocationPicker, { coordinates, pinRules } from '../../components/LocationPicker';
import PublicShell from '../../components/PublicShell';
import SelectField from '../../components/SelectField';
import { api } from '../../lib/api';
import { useForm } from '../../lib/hooks';
import { NEED_TYPES, toOptions } from '../../lib/operations';
import { rules } from '../../lib/validation';

// Public relief request form, no login (RR-01, S2-11).
const EMPTY = { submitterName: '', locationText: '', lat: '', lng: '', householdSize: '', needType: '', needDescription: '' };
const schema = {
  locationText: [rules.required('Location'), rules.minLength('Location', 2)],
  lat: pinRules(false),
  householdSize: [rules.required('Household size'), (v) => (/^\d+$/.test(v) && Number(v) >= 1 && Number(v) <= 500 ? '' : 'Household size must be a whole number from 1 to 500')],
  needType: [rules.required('Main need')],
  needDescription: [rules.required('Need description'), rules.minLength('Need description', 3), rules.maxLength('Need description', 2000)],
};

export default function PublicRequestPage() {
  const [reference, setReference] = useState('');
  const form = useForm(EMPTY, schema, async ({ lat, lng, ...v }) => {
    const res = await api.post('/public/requests', { ...v, ...coordinates({ lat, lng }), householdSize: Number(v.householdSize) });
    setReference(res.referenceNo);
    form.setValues(EMPTY);
    window.scrollTo(0, 0);
  });

  if (reference) {
    return (
      <PublicShell title="Your request has been received">
        <div role="status">
          <p>Your reference number is</p>
          <p className="my-3 text-2xl font-bold tracking-wide text-brand-700">{reference}</p>
          <p className="text-slate-700">Please write it down or take a screenshot. Relief staff will ask for it. They will now review your request.</p>
        </div>
        <button type="button" className="btn-secondary mt-6" onClick={() => setReference('')}>
          Send another request
        </button>
      </PublicShell>
    );
  }

  return (
    <PublicShell title="Request relief" subtitle="Tell us what your household needs. You do not need an account.">
      <form onSubmit={form.handleSubmit} noValidate className="space-y-4">
        {form.formError && <Alert type="error">{form.formError}</Alert>}
        <SelectField label="What do you need most?" required options={toOptions(NEED_TYPES)} {...form.field('needType')} />
        <FormField label="Describe what you need" required as="textarea" rows={4} {...form.field('needDescription')} />
        <FormField label="How many people are in your household?" required type="number" inputMode="numeric" min={1} {...form.field('householdSize')} />
        <FormField label="Where are you?" required maxLength={200} hint="Village, street or a landmark nearby" {...form.field('locationText')} />
        <LocationPicker lat={form.values.lat} lng={form.values.lng} onChange={(c) => form.set({ ...c, lat: c.lat ?? form.values.lat })} error={form.errors.lat || form.errors.lng} legend="Pin on the map" />
        <FormField label="Your name (optional)" maxLength={100} autoComplete="name" {...form.field('submitterName')} />
        <button type="submit" className="btn-primary w-full py-3 text-base" disabled={form.submitting}>
          {form.submitting ? 'Sending…' : 'Send request'}
        </button>
      </form>
    </PublicShell>
  );
}
