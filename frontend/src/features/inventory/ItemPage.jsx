import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Alert from '../../components/Alert';
import DataTable from '../../components/DataTable';
import Dialog from '../../components/Dialog';
import FilterBar from '../../components/FilterBar';
import FormField from '../../components/FormField';
import StatusBadge from '../../components/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import { downloadCsv } from '../../lib/download';
import { useForm, useLiveData } from '../../lib/hooks';
import { dayRange, formatDateTime } from '../../lib/operations';
import { ROLES } from '../../lib/roles';
import { rules } from '../../lib/validation';
import { Expiry, StockFlag } from './flags';

// Item record with its full transaction history (WI-08, S2-24).
const EMPTY = { from: '', to: '', type: '' };
const FIELDS = [
  { name: 'from', label: 'From', type: 'date' },
  { name: 'to', label: 'To', type: 'date' },
  { name: 'type', label: 'Transaction type', type: 'select', options: [{ value: 'in', label: 'Stock-in' }, { value: 'out', label: 'Stock-out' }] },
];

function ReverseDialog({ tx, onClose, onDone }) {
  const form = useForm({ reason: '' }, { reason: [rules.required('Reason'), rules.minLength('Reason', 3)] }, async (v) => {
    await api.post(`/warehouses/${tx.warehouseId}/transactions/${tx.txId}/reverse`, v);
    onDone();
  });
  return (
    <Dialog title={`Reverse ${tx.txId}`} onClose={onClose}>
      <form onSubmit={form.handleSubmit} noValidate className="space-y-4">
        {form.formError && <Alert type="error">{form.formError}</Alert>}
        <p className="text-sm">
          This records a stock-{tx.type === 'in' ? 'out' : 'in'} of {tx.quantity} {tx.unit} in {tx.warehouseName}. The original entry stays in the history.
        </p>
        <FormField label="Reason" required maxLength={150} {...form.field('reason')} />
        <button type="submit" className="btn-primary" disabled={form.submitting}>
          Record reversal
        </button>
      </form>
    </Dialog>
  );
}

export default function ItemPage() {
  const { code } = useParams();
  const { user } = useAuth();
  const path = `/items/${encodeURIComponent(code)}`;
  const [filters, setFilters] = useState(EMPTY);
  const [reversing, setReversing] = useState(null);
  const [exportError, setExportError] = useState('');
  const record = useLiveData(path, {}, ['inventory']);
  const history = useLiveData(`${path}/history`, dayRange(filters), ['inventory']);

  if (!record.data) {
    if (!record.error) return <p role="status">Loading…</p>;
    return (
      <section className="py-16 text-center">
        <h1 className="text-2xl font-semibold">{record.error.message}</h1>
        <Link to="/inventory" className="btn-primary mt-6">
          Back to inventory
        </Link>
      </section>
    );
  }

  const { item } = record.data;
  const columns = [
    { key: 'txId', header: 'Transaction', filterable: false },
    { key: 'at', header: 'Time', filterable: false, render: (r) => formatDateTime(r.at) },
    { key: 'type', header: 'Type', filterable: false, render: (r) => <StatusBadge label={r.type === 'in' ? 'Stock-in' : 'Stock-out'} tone={r.type === 'in' ? 'success' : 'info'} /> },
    { key: 'quantity', header: 'Quantity', filterable: false, render: (r) => `${r.type === 'in' ? '+' : '−'}${r.quantity.toLocaleString()}` },
    { key: 'balanceAfter', header: 'Balance', filterable: false, render: (r) => r.balanceAfter.toLocaleString() },
    { key: 'warehouseName', header: 'Warehouse', filterable: false },
    { key: 'reference', header: 'Reference', filterable: false },
    { key: 'userName', header: 'User', filterable: false },
  ];
  if (user.role === ROLES.WAREHOUSE_MANAGER) {
    columns.push({
      key: 'actions',
      header: 'Correction',
      sortable: false,
      filterable: false,
      render: (r) => {
        if (r.reversed) return 'Reversed';
        if (r.reversalOf) return 'Reversal';
        return (
          <button type="button" className="font-medium text-brand-700 underline" aria-label={`Reverse ${r.txId}`} onClick={() => setReversing(r)}>
            Reverse
          </button>
        );
      },
    });
  }

  return (
    <section className="space-y-5">
      <Link to="/inventory" className="text-sm font-medium text-brand-700 underline">
        Back to inventory
      </Link>
      <div>
        <h1 className="text-2xl font-semibold">{item.name}</h1>
        <p className="mt-1 text-slate-600">
          {item.itemCode} · {item.category} · counted in {item.unit}
        </p>
      </div>
      <ul className="grid grid-cols-3 gap-4" aria-label="Stock by warehouse">
        {item.levels.map((l) => (
          <li key={l.warehouseId} className="card space-y-2 p-4 text-sm">
            <p className="font-semibold">{l.warehouseName}</p>
            <p className="text-2xl font-semibold">
              {l.quantity.toLocaleString()} <span className="text-sm font-normal">{item.unit}</span>
            </p>
            <StockFlag level={l} />
            <p>
              <Expiry level={l} />
            </p>
          </li>
        ))}
        {!item.levels.length && <li className="text-sm text-slate-600">Not in stock in your warehouses.</li>}
      </ul>
      <div className="flex items-end justify-between">
        <h2 className="text-lg font-semibold">Transaction history</h2>
        <button
          type="button"
          className="btn-secondary"
          onClick={() => {
            setExportError('');
            downloadCsv(`${path}/history/export`, dayRange(filters), `${item.itemCode}-history.csv`).catch((err) => setExportError(err.message));
          }}
        >
          Export CSV
        </button>
      </div>
      <FilterBar label="History filters" fields={FIELDS} values={filters} onChange={setFilters} />
      {(history.error || exportError) && <Alert type="error">{history.error?.message || exportError}</Alert>}
      <DataTable caption="Transaction history" columns={columns} rows={history.data?.transactions || []} rowKey="txId" emptyMessage="No transactions match these filters." />
      {reversing && (
        <ReverseDialog
          tx={reversing}
          onClose={() => setReversing(null)}
          onDone={() => {
            setReversing(null);
            record.reload();
            history.reload();
          }}
        />
      )}
    </section>
  );
}
