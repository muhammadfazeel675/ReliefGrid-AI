import { useState } from 'react';
import { Link } from 'react-router-dom';
import Alert from '../../components/Alert';
import FormField from '../../components/FormField';
import SelectField from '../../components/SelectField';
import { api } from '../../lib/api';
import { useForm, useLiveData } from '../../lib/hooks';
import { rules } from '../../lib/validation';
import ItemSearch from './ItemSearch';

// Stock-in and stock-out form (WI-02, S2-18).
const EMPTY = { warehouseId: '', type: 'in', item: '', category: '', unit: '', quantity: '', reference: '', expiresAt: '' };
const schema = {
  warehouseId: [rules.required('Warehouse')],
  item: [rules.required('Item')],
  quantity: [(v) => (/^[1-9]\d*$/.test(String(v).trim()) ? '' : 'Quantity must be a whole number greater than 0')],
  reference: [rules.required('Reference')],
};

export default function StockFormPage() {
  const { data, error } = useLiveData('/inventory', {}, ['inventory']);
  const warehouses = (data?.warehouses || []).filter((w) => w.canRecord);
  const [saved, setSaved] = useState(null);
  const form = useForm(EMPTY, schema, async (v) => {
    setSaved(null);
    const res = await api.post(`/warehouses/${v.warehouseId}/transactions`, {
      type: v.type,
      item: v.item,
      quantity: v.quantity,
      reference: v.reference,
      expiresAt: v.type === 'in' && v.expiresAt ? new Date(`${v.expiresAt}T23:59:59`).toISOString() : undefined,
    });
    setSaved({ ...res, item: v.item, unit: v.unit });
    form.setValues({ ...EMPTY, warehouseId: v.warehouseId, type: v.type });
  });
  const suggestions = form.errors.suggestions || [];
  const pick = (i) => form.set({ item: i.name, category: i.category, unit: i.unit, suggestions: [] });

  return (
    <section className="max-w-2xl">
      <h1 className="text-2xl font-semibold">Record stock</h1>
      <p className="mt-1 text-slate-600">Entries cannot be edited or deleted. Correct a mistake with a reversal on the item’s history.</p>
      <form onSubmit={form.handleSubmit} noValidate className="card mt-6 space-y-4">
        {(form.formError || error) && <Alert type="error">{form.formError || error.message}</Alert>}
        {saved && (
          <Alert type="success">
            {saved.transaction.txId} recorded. The balance of {saved.item} is now {saved.balance} {saved.unit}.
          </Alert>
        )}
        <SelectField label="Warehouse" required options={warehouses.map((w) => ({ value: w.id, label: w.name }))} {...form.field('warehouseId')} />
        <fieldset>
          <legend className="text-sm font-medium">Transaction type</legend>
          <div className="mt-1 flex gap-6 text-sm">
            {[
              ['in', 'Stock-in'],
              ['out', 'Stock-out'],
            ].map(([value, label]) => (
              <label key={value} className="flex items-center gap-2">
                <input type="radio" name="type" value={value} checked={form.values.type === value} onChange={form.update} />
                {label}
              </label>
            ))}
          </div>
        </fieldset>
        <ItemSearch label="Item" required value={form.values.item} onText={(item) => form.set({ item, category: '', unit: '', suggestions: [] })} onSelect={pick} error={form.errors.item} />
        {suggestions.length > 0 && (
          <p className="text-sm">
            Did you mean{' '}
            {suggestions.map((s) => (
              <button key={s.itemCode} type="button" className="mr-3 font-medium text-brand-700 underline" onClick={() => pick(s)}>
                {s.name}
              </button>
            ))}
          </p>
        )}
        <div className="grid grid-cols-3 gap-4">
          <FormField label="Category" readOnly placeholder="From the item" name="category" value={form.values.category} />
          <FormField label="Quantity" required type="number" min={1} step={1} {...form.field('quantity')} />
          <FormField label="Unit" readOnly placeholder="From the item" name="unit" value={form.values.unit} />
        </div>
        <FormField label="Reference" required maxLength={200} hint="Delivery order ID or supplier note" {...form.field('reference')} />
        {form.values.type === 'in' && <FormField label="Expiry date" type="date" hint="Optional, for perishable items" {...form.field('expiresAt')} />}
        <div className="flex gap-3">
          <button type="submit" className="btn-primary" disabled={form.submitting}>
            {form.submitting ? 'Saving…' : 'Save transaction'}
          </button>
          <Link to="/inventory" className="btn-secondary">
            Back to inventory
          </Link>
        </div>
      </form>
    </section>
  );
}
