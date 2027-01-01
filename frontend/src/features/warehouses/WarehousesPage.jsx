import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Alert from '../../components/Alert';
import DataTable from '../../components/DataTable';
import FormField from '../../components/FormField';
import LocationPicker, { coordinates, pinRules } from '../../components/LocationPicker';
import SelectField from '../../components/SelectField';
import StatusBadge from '../../components/StatusBadge';
import { api } from '../../lib/api';
import { useForm, useLiveData } from '../../lib/hooks';
import { ROLES } from '../../lib/roles';
import { rules } from '../../lib/validation';

// Warehouse setup (WI-01, S2-16).
const EMPTY = { name: '', address: '', lat: '', lng: '', capacity: '', managerId: '' };
const schema = {
  name: [rules.required('Name'), rules.minLength('Name', 2)],
  address: [rules.required('Address'), rules.minLength('Address', 3)],
  capacity: [rules.required('Capacity'), (v) => (/^[1-9]\d*$/.test(v) ? '' : 'Capacity must be a whole number greater than 0')],
  managerId: [rules.required('Manager')],
  lat: pinRules(true),
};

function WarehouseForm({ warehouse, onSaved, onCancel }) {
  const [managers, setManagers] = useState([]);
  const [loadError, setLoadError] = useState('');
  const initial = warehouse
    ? { name: warehouse.name, address: warehouse.address, lat: String(warehouse.lat), lng: String(warehouse.lng), capacity: String(warehouse.capacity), managerId: warehouse.managerId }
    : EMPTY;
  const form = useForm(initial, schema, async (v) => {
    const body = { ...v, ...coordinates(v), capacity: Number(v.capacity) };
    await (warehouse ? api.put(`/warehouses/${warehouse.id}`, body) : api.post('/warehouses', body));
    onSaved(warehouse ? `${v.name} was updated.` : `${v.name} was created.`);
  });

  useEffect(() => {
    api
      .get('/users', { role: ROLES.WAREHOUSE_MANAGER, status: 'active' })
      .then((d) => setManagers(d.users.map((u) => ({ value: u.id, label: `${u.name} (${u.organization})` }))))
      .catch((err) => setLoadError(err.message));
  }, []);

  return (
    <form onSubmit={form.handleSubmit} noValidate className="card grid grid-cols-2 gap-6" aria-labelledby="warehouse-form">
      <div className="space-y-4">
        <h2 id="warehouse-form" className="text-lg font-semibold">
          {warehouse ? `Edit ${warehouse.name}` : 'New warehouse'}
        </h2>
        {(form.formError || loadError) && <Alert type="error">{form.formError || loadError}</Alert>}
        <FormField label="Name" required maxLength={120} {...form.field('name')} />
        <FormField label="Address" required maxLength={300} {...form.field('address')} />
        <FormField label="Capacity (units)" required type="number" min={1} step={1} {...form.field('capacity')} />
        <SelectField label="Manager" required options={managers} {...form.field('managerId')} />
        <div className="flex gap-3">
          <button type="submit" className="btn-primary" disabled={form.submitting}>
            {form.submitting ? 'Saving…' : 'Save warehouse'}
          </button>
          <button type="button" className="btn-secondary" onClick={onCancel}>
            Cancel
          </button>
        </div>
      </div>
      <LocationPicker required lat={form.values.lat} lng={form.values.lng} onChange={(c) => form.set({ ...c, lat: c.lat ?? form.values.lat })} error={form.errors.lat || form.errors.lng} />
    </form>
  );
}

export default function WarehousesPage() {
  const { data, error, reload } = useLiveData('/warehouses', {}, ['inventory']);
  // null: list only, 'new': empty form, a warehouse: edit form
  const [editing, setEditing] = useState(null);
  const [message, setMessage] = useState(null);

  async function setActive(w) {
    try {
      await api.patch(`/warehouses/${w.id}/status`, { active: !w.active });
      setMessage({ type: 'success', text: `${w.name} is now ${w.active ? 'inactive' : 'active'}.` });
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    }
    reload();
  }

  const columns = [
    { key: 'name', header: 'Name', filterable: false },
    { key: 'address', header: 'Address', filterable: false },
    { key: 'capacity', header: 'Capacity', filterable: false, render: (w) => `${w.capacity.toLocaleString()} units` },
    { key: 'managerName', header: 'Manager', filterable: false },
    { key: 'active', header: 'Status', filterable: false, sortValue: (w) => (w.active ? 0 : 1), render: (w) => <StatusBadge label={w.active ? 'Active' : 'Inactive'} tone={w.active ? 'success' : 'neutral'} /> },
    {
      key: 'actions',
      header: 'Actions',
      sortable: false,
      filterable: false,
      render: (w) => (
        <span className="flex gap-3 font-medium text-brand-700">
          <Link to={`/inventory?warehouse=${w.id}`} className="underline">
            Inventory
          </Link>
          <button type="button" className="underline" aria-label={`Edit ${w.name}`} onClick={() => setEditing(w)}>
            Edit
          </button>
          <button type="button" className="underline" aria-label={`${w.active ? 'Deactivate' : 'Activate'} ${w.name}`} onClick={() => setActive(w)}>
            {w.active ? 'Deactivate' : 'Activate'}
          </button>
        </span>
      ),
    },
  ];

  return (
    <section className="space-y-6">
      <div className="flex items-end justify-between">
        <h1 className="text-2xl font-semibold">Warehouses</h1>
        {!editing && (
          <button type="button" className="btn-primary" onClick={() => setEditing('new')}>
            New warehouse
          </button>
        )}
      </div>
      {error && <Alert type="error">{error.message}</Alert>}
      {message && <Alert type={message.type}>{message.text}</Alert>}
      {editing && (
        <WarehouseForm
          key={editing.id || 'new'}
          warehouse={editing === 'new' ? null : editing}
          onCancel={() => setEditing(null)}
          onSaved={(text) => {
            setEditing(null);
            setMessage({ type: 'success', text });
            reload();
          }}
        />
      )}
      <DataTable caption="Warehouses" stateKey="warehouses" columns={columns} rows={data?.warehouses || []} emptyMessage="No warehouses yet." />
    </section>
  );
}
