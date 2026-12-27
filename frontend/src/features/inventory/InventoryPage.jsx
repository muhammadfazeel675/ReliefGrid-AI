import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Alert from '../../components/Alert';
import DataTable from '../../components/DataTable';
import { useAuth } from '../../context/AuthContext';
import { useLiveData } from '../../lib/hooks';
import { formatDateTime } from '../../lib/operations';
import { ROLES } from '../../lib/roles';
import { Expiry, StockFlag } from './flags';
import ItemSearch from './ItemSearch';

// Inventory dashboard (WI-03, S2-21, S2-26). /inventory?warehouse=<id> is one warehouse's own
// dashboard. Levels reload when the gateway reports a stock movement.
const itemLink = (r) => (
  <Link to={`/inventory/items/${r.itemCode}`} className="font-medium text-brand-700 underline">
    {r.name}
  </Link>
);

const levelColumns = [
  { key: 'itemCode', header: 'Code' },
  { key: 'name', header: 'Item', render: itemLink },
  { key: 'category', header: 'Category' },
  { key: 'warehouseName', header: 'Warehouse' },
  { key: 'quantity', header: 'Stock', filterable: false, render: (r) => `${r.quantity.toLocaleString()} ${r.unit}` },
  { key: 'stockFlag', header: 'Level', filterable: false, render: (r) => <StockFlag level={r} /> },
  { key: 'expiresAt', header: 'Expiry', filterable: false, render: (r) => <Expiry level={r} /> },
  { key: 'updatedAt', header: 'Last updated', filterable: false, render: (r) => formatDateTime(r.updatedAt) },
];

const totalColumns = [
  { key: 'itemCode', header: 'Code' },
  { key: 'name', header: 'Item', render: itemLink },
  { key: 'category', header: 'Category' },
  { key: 'quantity', header: 'Total stock', filterable: false, render: (r) => `${r.quantity.toLocaleString()} ${r.unit}` },
  { key: 'warehouses', header: 'Warehouses', filterable: false },
  { key: 'updatedAt', header: 'Last updated', filterable: false, render: (r) => formatDateTime(r.updatedAt) },
];

export function InventoryWidget() {
  const { data } = useLiveData('/inventory', {}, ['inventory']);
  const flagged = (data?.levels || []).filter((l) => l.stockFlag !== 'ok' || l.expiryFlag);
  return (
    <>
      {data && !flagged.length && <p className="text-sm text-slate-600">No low or expiring stock in your warehouses.</p>}
      <ul className="divide-y divide-slate-100 text-sm">
        {flagged.slice(0, 8).map((l) => (
          <li key={l.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
            <span>
              {itemLink(l)}
              <span className="block text-xs text-slate-600">
                {l.warehouseName}, {l.quantity} {l.unit}
              </span>
            </span>
            {l.expiryFlag ? <Expiry level={l} /> : <StockFlag level={l} />}
          </li>
        ))}
      </ul>
      <Link to="/inventory" className="mt-3 inline-block text-sm font-medium text-brand-700 underline">
        Open inventory
      </Link>
    </>
  );
}

export default function InventoryPage() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const [view, setView] = useState('levels');
  const warehouse = params.get('warehouse') || '';
  const { data, error } = useLiveData('/inventory', { warehouse }, ['inventory']);

  return (
    <section className="space-y-5">
      <div className="flex items-end justify-between">
        <h1 className="text-2xl font-semibold">Inventory</h1>
        {user.role === ROLES.WAREHOUSE_MANAGER && (
          <Link to="/inventory/record" className="btn-primary">
            Record stock
          </Link>
        )}
      </div>
      <div className="card grid grid-cols-3 items-end gap-4 p-4">
        <ItemSearch label="Find an item" />
        <label className="text-sm font-medium">
          Warehouse
          <select className="input mt-1" value={warehouse} onChange={(e) => setParams(e.target.value ? { warehouse: e.target.value } : {})}>
            <option value="">All warehouses</option>
            {data?.warehouses.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
                {w.active ? '' : ' (inactive)'}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium">
          Show
          <select className="input mt-1" value={view} onChange={(e) => setView(e.target.value)}>
            <option value="levels">Stock per warehouse</option>
            <option value="totals">Total per item</option>
          </select>
        </label>
      </div>
      {error && <Alert type="error">{error.message}</Alert>}
      {data && !data.warehouses.length && <Alert type="info">No warehouse is assigned to you yet. A system administrator can assign one.</Alert>}
      {view === 'levels' ? (
        <DataTable key="levels" caption="Stock per item and warehouse" stateKey="inventory-levels" columns={levelColumns} rows={data?.levels || []} emptyMessage="No stock recorded yet." />
      ) : (
        <DataTable key="totals" caption="Total stock per item" stateKey="inventory-totals" columns={totalColumns} rows={data?.totals || []} rowKey="itemCode" emptyMessage="No stock recorded yet." />
      )}
    </section>
  );
}
