import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Alert from '../../components/Alert';
import DataTable from '../../components/DataTable';
import FilterBar from '../../components/FilterBar';
import { api } from '../../lib/api';
import { useLiveData, useSessionState } from '../../lib/hooks';
import { dayRange, NEED_TYPES, REQUEST_STATUSES, SEVERITIES, toOptions } from '../../lib/operations';
import { ROLES } from '../../lib/roles';
import { requestColumns } from './columns';

// Request queue (RR-09, S2-34). Filters combine and stay set until the browser tab is closed.
const EMPTY = { q: '', needType: '', urgency: '', status: '', coordinator: '', location: '', from: '', to: '' };

export default function RequestQueuePage() {
  const navigate = useNavigate();
  const [filters, setFilters] = useSessionState('rg-request-queue', EMPTY);
  const [coordinators, setCoordinators] = useState([]);
  const { data, error } = useLiveData('/requests', dayRange(filters), ['requests']);

  useEffect(() => {
    api
      .get('/users', { role: ROLES.FIELD_COORDINATOR })
      .then((d) => setCoordinators(d.users.map((u) => ({ value: u.id, label: u.name }))))
      .catch(() => {});
  }, []);

  const fields = [
    { name: 'q', label: 'Search', type: 'text', placeholder: 'Reference, name or location', wide: true },
    { name: 'needType', label: 'Category', type: 'select', options: toOptions(NEED_TYPES) },
    { name: 'urgency', label: 'Urgency', type: 'select', options: toOptions(SEVERITIES) },
    { name: 'status', label: 'Status', type: 'select', options: toOptions(REQUEST_STATUSES) },
    { name: 'coordinator', label: 'Coordinator', type: 'select', options: coordinators },
    { name: 'location', label: 'Location', type: 'text' },
    { name: 'from', label: 'Submitted from', type: 'date' },
    { name: 'to', label: 'Submitted to', type: 'date' },
  ];

  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-semibold">Relief requests</h1>
      <FilterBar label="Request filters" fields={fields} values={filters} onChange={setFilters} />
      {error && <Alert type="error">{error.message}</Alert>}
      <p role="status" className="text-sm text-slate-600">
        {data ? `${data.total} request${data.total === 1 ? '' : 's'} found${data.total > data.requests.length ? `, showing the latest ${data.requests.length}` : ''}` : 'Loading…'}
      </p>
      <DataTable caption="Relief request queue" stateKey="request-queue" columns={requestColumns} rows={data?.requests || []} emptyMessage="No requests match these filters." onRowClick={(r) => navigate(`/requests/${r.referenceNo}`)} />
    </section>
  );
}
