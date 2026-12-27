// Integration tests for warehouses and stock (WI-01, WI-02, WI-03, WI-07, WI-08; S2-25).
const request = require('supertest');
const { createApp } = require('../src/app');
const AuditLog = require('../src/models/AuditLog');
const InventoryLevel = require('../src/models/InventoryLevel');
const StockTransaction = require('../src/models/StockTransaction');
const { seedItems } = require('../scripts/seed-items');
const { createUser, authHeader } = require('./helpers');

const app = createApp();
let root;
let bilal;
let other;

beforeEach(async () => {
  await seedItems();
  await Promise.all([InventoryLevel.init(), StockTransaction.init()]);
  root = await createUser('system_admin');
  bilal = await createUser('warehouse_manager', { name: 'Bilal Ahmed' });
  other = await createUser('warehouse_manager');
});

const body = (overrides = {}) => ({ name: 'Multan Central', address: 'Industrial Estate, Multan', lat: 30.2, lng: 71.45, capacity: 5000, managerId: bilal.id, ...overrides });
const createWarehouse = (overrides) => request(app).post('/api/warehouses').set(authHeader(root)).send(body(overrides));
const record = (user, warehouseId, data) =>
  request(app).post(`/api/warehouses/${warehouseId}/transactions`).set(authHeader(user)).send({ item: 'Rice 10 kg', reference: 'Supplier note 1', ...data });
const get = (user, url, query = {}) => request(app).get(url).query(query).set(authHeader(user));

describe('warehouses (WI-01)', () => {
  test('are created by a system administrator, with a unique name, and can be deactivated', async () => {
    const res = await createWarehouse();
    expect(res.status).toBe(201);
    expect(res.body.warehouse).toMatchObject({ active: true, managerName: 'Bilal Ahmed', capacity: 5000 });
    const dup = await createWarehouse({ name: 'multan central' });
    expect(dup.status).toBe(409);
    expect(dup.body.error.message).toBe('Warehouse name already exists');
    expect((await createWarehouse({ name: 'X1', managerId: root.id })).status).toBe(400);
    expect((await request(app).post('/api/warehouses').set(authHeader(bilal)).send(body({ name: 'Y1' }))).status).toBe(403);

    const url = `/api/warehouses/${res.body.warehouse.id}`;
    expect((await request(app).put(url).set(authHeader(root)).send(body({ capacity: 6000 }))).body.warehouse.capacity).toBe(6000);
    expect((await request(app).patch(`${url}/status`).set(authHeader(root)).send({ active: false })).body.warehouse.active).toBe(false);
    expect((await get(root, '/api/warehouses')).body.warehouses).toHaveLength(1);
    expect((await get(other, '/api/warehouses')).body.warehouses).toHaveLength(0);
  });
});

describe('stock transactions (WI-02)', () => {
  let warehouse;
  beforeEach(async () => {
    warehouse = (await createWarehouse()).body.warehouse;
    await record(bilal, warehouse.id, { type: 'in', quantity: 100 });
  });

  test('update the balance and never take it below zero', async () => {
    expect((await record(bilal, warehouse.id, { type: 'in', quantity: 50 })).body.balance).toBe(150);
    expect((await record(bilal, warehouse.id, { type: 'out', quantity: 30, item: 'ITM-0001' })).body.balance).toBe(120);
    const tooMuch = await record(bilal, warehouse.id, { type: 'out', quantity: 500 });
    expect(tooMuch.status).toBe(422);
    expect(tooMuch.body.error).toMatchObject({ code: 'NOT_ENOUGH_STOCK', details: { balance: 120 } });
    expect((await InventoryLevel.findOne().lean()).quantity).toBe(120);
    expect(await AuditLog.countDocuments({ module: 'inventory', outcome: 'success' })).toBe(3);
  });

  test('follow the decision table for refusals, in order', async () => {
    const denied = await record(other, warehouse.id, { type: 'out', quantity: 'x', item: 'nothing' });
    expect(denied.status).toBe(403);
    expect(await AuditLog.countDocuments({ module: 'inventory', action: 'access.denied' })).toBe(1);
    const unknown = await record(bilal, warehouse.id, { type: 'out', quantity: 0, item: 'Rics 10 kg' });
    expect(unknown.status).toBe(404);
    expect(unknown.body.error.details.suggestions.map((s) => s.name)).toContain('Rice 10 kg');
    for (const quantity of [0, -5, 1.5, 'abc', '']) {
      expect((await record(bilal, warehouse.id, { type: 'out', quantity })).body.error.details.quantity).toBe('Quantity must be a whole number greater than 0');
    }
    await request(app).patch(`/api/warehouses/${warehouse.id}/status`).set(authHeader(root)).send({ active: false });
    expect((await record(bilal, warehouse.id, { type: 'out', quantity: 1 })).body.error.code).toBe('WAREHOUSE_INACTIVE');
    expect(await StockTransaction.countDocuments()).toBe(1);
  });

  test('simultaneous stock-outs cannot oversell', async () => {
    const results = await Promise.all(Array.from({ length: 8 }, () => record(bilal, warehouse.id, { type: 'out', quantity: 30 })));
    expect(results.filter((r) => r.status === 201)).toHaveLength(3);
    expect((await InventoryLevel.findOne().lean()).quantity).toBe(10);
  });

  test('are immutable and corrected once with a reversal', async () => {
    const { transaction } = (await record(bilal, warehouse.id, { type: 'out', quantity: 40 })).body;
    await expect(StockTransaction.deleteOne({ txId: transaction.txId })).rejects.toThrow('cannot be edited or deleted');
    const reverse = () => request(app).post(`/api/warehouses/${warehouse.id}/transactions/${transaction.txId}/reverse`).set(authHeader(bilal)).send({ reason: 'Wrong item' });
    const results = await Promise.all([reverse(), reverse()]);
    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
    expect((await InventoryLevel.findOne().lean()).quantity).toBe(100);
    expect((await reverse()).body.error.code).toBe('ALREADY_REVERSED');
  });
});

describe('dashboard, search and history (WI-03, WI-07, WI-08)', () => {
  test('show own warehouses only, with totals and flags', async () => {
    const a = (await createWarehouse()).body.warehouse;
    const b = (await createWarehouse({ name: 'Lahore North' })).body.warehouse;
    const c = (await createWarehouse({ name: 'Karachi Port', managerId: other.id })).body.warehouse;
    const soon = new Date(Date.now() + 3 * 86400000).toISOString();
    await record(bilal, a.id, { type: 'in', quantity: 120, expiresAt: soon });
    await record(bilal, b.id, { type: 'in', quantity: 10 });
    await record(other, c.id, { type: 'in', quantity: 999 });

    const all = (await get(bilal, '/api/inventory')).body;
    expect(all.warehouses.map((w) => w.name)).toEqual(['Lahore North', 'Multan Central']);
    expect(all.levels.map((l) => [l.warehouseName, l.quantity, l.stockFlag, l.expiryFlag])).toEqual([
      ['Lahore North', 10, 'low', null],
      ['Multan Central', 120, 'ok', 'expiring'],
    ]);
    expect(all.totals).toEqual([expect.objectContaining({ itemCode: 'ITM-0001', quantity: 130, warehouses: 2 })]);
    expect((await get(bilal, '/api/inventory', { warehouse: b.id })).body.levels).toHaveLength(1);
    expect((await get(bilal, '/api/inventory', { warehouse: c.id })).status).toBe(404);
    expect((await get(root, '/api/inventory')).body.totals[0].quantity).toBe(1129);

    // Emptying the shelf clears the old expiry date.
    await record(bilal, a.id, { type: 'out', quantity: 120 });
    await record(bilal, a.id, { type: 'in', quantity: 60 });
    expect((await get(bilal, '/api/inventory', { warehouse: a.id })).body.levels[0]).toMatchObject({ quantity: 60, expiresAt: null });
  });

  test('suggest items by name and code', async () => {
    const names = async (q) => (await get(bilal, '/api/items/suggest', { q })).body.items.map((i) => i.name);
    expect(await names('Ri')).toEqual(['Rice 10 kg', 'Rice 25 kg']);
    expect(await names('itm-0042')).toEqual(['Children’s clothing set']);
    expect(await names('xyz')).toEqual([]);
    expect((await get(bilal, '/api/items/suggest', { q: 'r' })).status).toBe(400);
  });

  test('history filters by date and type and exports the same rows', async () => {
    const a = (await createWarehouse()).body.warehouse;
    await record(bilal, a.id, { type: 'in', quantity: 100 });
    await record(bilal, a.id, { type: 'out', quantity: 5, reference: 'DO-1' });
    await StockTransaction.collection.updateOne({ type: 'in' }, { $set: { createdAt: new Date('2026-11-26T10:00:00Z') } });
    const url = '/api/items/ITM-0001/history';
    const rows = (await get(bilal, url)).body.transactions;
    expect(rows.map((r) => [r.type, r.quantity, r.balanceAfter, r.userName])).toEqual([['in', 100, 100, 'Bilal Ahmed'], ['out', 5, 95, 'Bilal Ahmed']]);
    const november = { from: '2026-11-25', to: '2026-11-30' };
    expect((await get(bilal, url, november)).body.transactions).toHaveLength(1);
    expect((await get(bilal, url, { type: 'out' })).body.transactions[0].reference).toBe('DO-1');
    expect((await get(other, url)).body.transactions).toHaveLength(0);
    const csv = await get(bilal, `${url}/export`, november);
    expect(csv.text.split('\r\n')).toHaveLength(2);
    expect(csv.headers['content-disposition']).toContain('ITM-0001-history.csv');
  });
});
