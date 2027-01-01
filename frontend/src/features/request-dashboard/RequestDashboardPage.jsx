import { Link, useNavigate } from 'react-router-dom';
import Alert from '../../components/Alert';
import DataTable from '../../components/DataTable';
import FilterBar from '../../components/FilterBar';
import { useLiveData, useSessionState } from '../../lib/hooks';
import { dayRange, NEED_TYPES, REQUEST_STATUSES, toOptions } from '../../lib/operations';
import { requestColumns } from '../request-queue/columns';

// Real-time dashboard of relief requests (RR-05, S2-13). Counts and list use the same filters
// and reload when the gateway reports a new or changed request.
const EMPTY = { incident: '', status: '', needType: '', from: '', to: '' };

function Counts({ title, labels, counts }) {
  return (
    <div>
      <h2 className="text-sm font-semibold text-slate-700">{title}</h2>
      <dl className="mt-2 grid grid-cols-3 gap-3 xl:grid-cols-6">
        {Object.entries(labels).map(([id, label]) => (
          <div key={id} className="flex flex-col-reverse rounded-md border border-slate-200 bg-white p-3">
            <dt className="text-xs text-slate-600">{label}</dt>
            <dd className="text-2xl font-semibold">{counts ? counts[id] : '–'}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export function RequestSummary() {
  const { data } = useLiveData('/requests/stats', {}, ['requests']);
  return (
    <>
      <Counts title="By status" labels={REQUEST_STATUSES} counts={data?.byStatus} />
      <Link to="/requests/dashboard" className="mt-4 inline-block text-sm font-medium text-brand-700 underline">
        Open request dashboard
      </Link>
    </>
  );
}

export default function RequestDashboardPage() {
  const navigate = useNavigate();
  const [filters, setFilters] = useSessionState('rg-request-dashboard', EMPTY);
  const params = dayRange(filters);
  const stats = useLiveData('/requests/stats', params, ['requests']);
  const list = useLiveData('/requests', params, ['requests']);
  const incidents = useLiveData('/incidents', { archived: true }, ['incidents']);
  const error = stats.error || list.error;

  const fields = [
    { name: 'incident', label: 'Incident', type: 'select', wide: true, options: (incidents.data?.incidents || []).map((i) => ({ value: i.incidentId, label: `${i.name} (${i.incidentId})` })) },
    { name: 'status', label: 'Status', type: 'select', options: toOptions(REQUEST_STATUSES) },
    { name: 'needType', label: 'Need type', type: 'select', options: toOptions(NEED_TYPES) },
    { name: 'from', label: 'Submitted from', type: 'date' },
    { name: 'to', label: 'Submitted to', type: 'date' },
  ];

  return (
    <section className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold">Request dashboard</h1>
        <p role="status" className="mt-1 text-slate-600">
          {stats.data ? `${stats.data.total} request${stats.data.total === 1 ? '' : 's'}. New requests appear here by themselves.` : 'Loading…'}
        </p>
      </div>
      <FilterBar label="Dashboard filters" fields={fields} values={filters} onChange={setFilters} />
      {error && <Alert type="error">{error.message}</Alert>}
      <Counts title="By status" labels={REQUEST_STATUSES} counts={stats.data?.byStatus} />
      <Counts title="By need type" labels={NEED_TYPES} counts={stats.data?.byNeedType} />
      <DataTable caption="Relief requests" stateKey="request-dashboard" columns={requestColumns} rows={list.data?.requests || []} emptyMessage="No requests match these filters." onRowClick={(r) => navigate(`/requests/${r.referenceNo}`)} />
    </section>
  );
}
