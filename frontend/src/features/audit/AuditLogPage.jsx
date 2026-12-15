import { useCallback, useEffect, useState } from 'react';
import Alert from '../../components/Alert';
import DataTable from '../../components/DataTable';
import StatusBadge from '../../components/StatusBadge';
import { api } from '../../lib/api';

// Audit log viewer (AC-09, S1-11): filter by user, date range, action and module, then
// export the same selection as CSV. Entries are read-only.
const EMPTY = { user: '', module: '', action: '', from: '', to: '', outcome: '' };
const FILTER_KEY = 'rg-audit-filters';

function formatDate(value) {
  return new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'medium' });
}

function detailsText(details) {
  if (!details) return '';
  return Object.entries(details)
    .map(([k, v]) => `${k}: ${typeof v === 'object' ? JSON.stringify(v) : v}`)
    .join(', ');
}

const columns = [
  { key: 'createdAt', header: 'Time', render: (r) => formatDate(r.createdAt), filterValue: (r) => formatDate(r.createdAt) },
  { key: 'userEmail', header: 'User', render: (r) => r.userEmail || 'System' },
  { key: 'userRole', header: 'Role' },
  { key: 'module', header: 'Module' },
  { key: 'action', header: 'Action', render: (r) => <code className="text-xs">{r.action}</code> },
  { key: 'recordId', header: 'Record ID', render: (r) => <span className="font-mono text-xs">{r.recordId}</span> },
  { key: 'outcome', header: 'Outcome', render: (r) => <StatusBadge status={r.outcome} /> },
  { key: 'details', header: 'Details', sortable: false, filterValue: (r) => detailsText(r.details), render: (r) => <span className="text-xs text-slate-600">{detailsText(r.details)}</span> },
];

export default function AuditLogPage() {
  const [filters, setFilters] = useState(() => JSON.parse(sessionStorage.getItem(FILTER_KEY) || 'null') || EMPTY);
  const [applied, setApplied] = useState(filters);
  const [data, setData] = useState({ items: [], total: 0 });
  const [facets, setFacets] = useState({ modules: [], actions: [] });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (f) => {
    setLoading(true);
    setError('');
    try {
      setData(await api.get('/audit-logs', { ...f, limit: 100 }));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(applied);
    sessionStorage.setItem(FILTER_KEY, JSON.stringify(applied));
  }, [applied, load]);

  useEffect(() => {
    api.get('/audit-logs/facets').then(setFacets).catch(() => {});
  }, []);

  function update(e) {
    setFilters((f) => ({ ...f, [e.target.name]: e.target.value }));
  }

  async function exportCsv() {
    try {
      const res = await api.download('/audit-logs/export', applied);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `audit-log-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section>
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Audit log</h1>
          <p className="mt-1 text-slate-600">Every consequential action, who did it and when. Entries cannot be edited or deleted.</p>
        </div>
        <button type="button" className="btn-secondary" onClick={exportCsv}>
          Export CSV
        </button>
      </div>

      <form
        className="card mt-6 grid grid-cols-3 gap-4 xl:grid-cols-6"
        onSubmit={(e) => {
          e.preventDefault();
          setApplied(filters);
        }}
        aria-label="Audit log filters"
      >
        <label className="text-sm font-medium">
          User email
          <input name="user" value={filters.user} onChange={update} className="input mt-1" placeholder="name@org.org" />
        </label>
        <label className="text-sm font-medium">
          Module
          <select name="module" value={filters.module} onChange={update} className="input mt-1">
            <option value="">All modules</option>
            {facets.modules.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium">
          Action
          <select name="action" value={filters.action} onChange={update} className="input mt-1">
            <option value="">All actions</option>
            {facets.actions.map((a) => (
              <option key={a}>{a}</option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium">
          From
          <input type="date" name="from" value={filters.from} onChange={update} className="input mt-1" />
        </label>
        <label className="text-sm font-medium">
          To
          <input type="date" name="to" value={filters.to} onChange={update} className="input mt-1" />
        </label>
        <div className="flex items-end gap-2">
          <button type="submit" className="btn-primary">
            Apply
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => {
              setFilters(EMPTY);
              setApplied(EMPTY);
            }}
          >
            Reset
          </button>
        </div>
      </form>

      <div className="mt-6 space-y-3">
        {error && <Alert type="error">{error}</Alert>}
        <p className="text-sm text-slate-600" aria-live="polite">
          {loading ? 'Loading…' : `${data.total} matching entr${data.total === 1 ? 'y' : 'ies'}${data.total > data.items.length ? `, showing the latest ${data.items.length}` : ''}`}
        </p>
        <DataTable columns={columns} rows={data.items} rowKey="_id" stateKey="audit-log" caption="Audit log entries" />
      </div>
    </section>
  );
}
