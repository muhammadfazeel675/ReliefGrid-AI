import { useEffect, useState } from 'react';
import Alert from '../../components/Alert';
import DataTable from '../../components/DataTable';
import FilterBar from '../../components/FilterBar';
import StatusBadge from '../../components/StatusBadge';
import { api } from '../../lib/api';
import { useLiveData, useSessionState } from '../../lib/hooks';

// Volunteer directory (VS-07, S2-42). Only activated volunteers are listed.
const EMPTY = { q: '', available: '', location: '', organization: '', skills: [] };
const FIELDS = [
  { name: 'q', label: 'Search', type: 'text', placeholder: 'Name or organization' },
  { name: 'available', label: 'Availability', type: 'select', options: [{ value: 'true', label: 'Available' }, { value: 'false', label: 'Unavailable' }] },
  { name: 'location', label: 'Location', type: 'text' },
  { name: 'organization', label: 'Organization', type: 'text' },
];

const columns = [
  { key: 'name', header: 'Name', filterable: false },
  { key: 'organization', header: 'Organization', filterable: false },
  { key: 'skills', header: 'Skills', filterable: false, sortValue: (r) => r.skills.join(', '), render: (r) => r.skills.join(', ') },
  { key: 'locationText', header: 'Location', filterable: false },
  { key: 'available', header: 'Availability', filterable: false, sortValue: (r) => (r.available ? 0 : 1), render: (r) => <StatusBadge label={r.available ? 'Available' : 'Unavailable'} tone={r.available ? 'success' : 'neutral'} /> },
  { key: 'activeAssignments', header: 'Active assignments', filterable: false },
  { key: 'hoursLogged', header: 'Hours logged', filterable: false },
  { key: 'email', header: 'Contact', filterable: false, render: (r) => <>{r.email}<span className="block text-xs text-slate-600">{r.phone}</span></> },
];

export default function VolunteerDirectoryPage() {
  const [filters, setFilters] = useSessionState('rg-volunteer-filters', EMPTY);
  const [skills, setSkills] = useState([]);
  const { data, error } = useLiveData('/volunteers', { ...filters, skills: filters.skills.join(',') }, ['volunteers']);

  useEffect(() => {
    api
      .get('/volunteers/skills')
      .then((d) => setSkills(d.skills.map((s) => s.name)))
      .catch(() => {});
  }, []);

  function toggle(name) {
    setFilters((f) => ({ ...f, skills: f.skills.includes(name) ? f.skills.filter((s) => s !== name) : [...f.skills, name] }));
  }

  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-semibold">Volunteers</h1>
      <FilterBar label="Volunteer filters" fields={FIELDS} values={filters} onChange={setFilters} empty={EMPTY}>
        <fieldset className="col-span-full">
          <legend className="text-sm font-medium">Skills (volunteers with all of the selected skills)</legend>
          <div className="mt-1 flex flex-wrap gap-2">
            {skills.map((s) => (
              <button
                key={s}
                type="button"
                aria-pressed={filters.skills.includes(s)}
                onClick={() => toggle(s)}
                className={`rounded-full border px-3 py-1 text-sm ${filters.skills.includes(s) ? 'border-brand-600 bg-brand-600 text-white' : 'border-slate-400 bg-white hover:bg-slate-100'}`}
              >
                {filters.skills.includes(s) && <span aria-hidden="true">✓ </span>}
                {s}
              </button>
            ))}
          </div>
        </fieldset>
      </FilterBar>
      {error && <Alert type="error">{error.message}</Alert>}
      <p role="status" className="text-sm text-slate-600">
        {data ? `${data.volunteers.length} volunteer${data.volunteers.length === 1 ? '' : 's'} found` : 'Loading…'}
      </p>
      <DataTable caption="Volunteers" stateKey="volunteers" columns={columns} rows={data?.volunteers || []} emptyMessage="No volunteers match these filters." />
    </section>
  );
}
