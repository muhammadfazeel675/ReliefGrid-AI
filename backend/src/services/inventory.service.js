// Stock movements, balances, item search and history (WI-02, WI-03, WI-07, WI-08).
const InventoryLevel = require('../models/InventoryLevel');
const Item = require('../models/Item');
const StockTransaction = require('../models/StockTransaction');
const Warehouse = require('../models/Warehouse');
const AppError = require('../utils/AppError');
const audit = require('./audit.service');
const realtime = require('./realtime');
const { nextId } = require('../models/Counter');
const { contains, wordPrefix, dateRange } = require('../utils/search');
const { ROLES, ADMIN_ROLES } = require('../config/roles');

const VIEW_ROLES = [...ADMIN_ROLES, ROLES.WAREHOUSE_MANAGER];
const EXPIRY_WARNING_DAYS = 7;

const itemJson = (i) => ({ itemCode: i.itemCode, name: i.name, category: i.category, unit: i.unit });

function stockFlag(quantity, threshold) {
  if (quantity <= 0) return 'out';
  return quantity <= threshold ? 'low' : 'ok';
}

function expiryFlag(expiresAt, quantity) {
  if (!expiresAt || quantity <= 0) return null;
  const days = (expiresAt.getTime() - Date.now()) / 86400000;
  if (days < 0) return 'expired';
  return days <= EXPIRY_WARNING_DAYS ? 'expiring' : null;
}

/** Warehouses this user may look at: all for administrators, their own for a manager. */
async function visibleWarehouses(user) {
  const filter = ADMIN_ROLES.includes(user.role) ? {} : { manager: user._id };
  return Warehouse.find(filter).sort({ name: 1 }).lean();
}

async function findItem(codeOrName) {
  const text = String(codeOrName || '').trim();
  if (!text) return null;
  const byCode = await Item.findOne({ itemCode: text.toUpperCase() });
  return byCode || Item.findOne({ name: new RegExp(`^${contains(text).source}$`, 'i') });
}

function matchItems(text, limit = 8) {
  return Item.find({ $or: [{ name: wordPrefix(text) }, { itemCode: contains(text) }] }).sort({ name: 1 }).limit(limit).lean();
}

// Balance changes are single atomic updates, so two people recording at once cannot take the
// stock below zero.
async function applyMovement({ warehouse, item, type, quantity, expiresAt }) {
  const key = { warehouse: warehouse._id, item: item._id };
  if (type === 'out') {
    return InventoryLevel.findOneAndUpdate(
      { ...key, quantity: { $gte: quantity } },
      [
        {
          $set: {
            quantity: { $subtract: ['$quantity', quantity] },
            // Once the shelf is empty the old expiry date no longer applies.
            expiresAt: { $cond: [{ $eq: ['$quantity', quantity] }, null, '$expiresAt'] },
            updatedAt: '$$NOW',
          },
        },
      ],
      { new: true }
    );
  }
  const add = () =>
    InventoryLevel.findOneAndUpdate(
      key,
      [
        {
          $set: {
            quantity: { $add: [{ $ifNull: ['$quantity', 0] }, quantity] },
            // $min ignores missing dates, so this keeps the earliest one.
            expiresAt: { $min: ['$expiresAt', expiresAt || null] },
            createdAt: { $ifNull: ['$createdAt', '$$NOW'] },
            updatedAt: '$$NOW',
          },
        },
      ],
      { new: true, upsert: true }
    );
  try {
    return await add();
  } catch (err) {
    // Two first stock-ins of the same item at once: the second one updates instead.
    if (err.code !== 11000) throw err;
    return add();
  }
}

async function save({ warehouse, item, type, quantity, reference, expiresAt, reversalOf }, { user, req }) {
  const level = await applyMovement({ warehouse, item, type, quantity, expiresAt });
  if (!level) {
    const current = await InventoryLevel.findOne({ warehouse: warehouse._id, item: item._id }).lean();
    const balance = current?.quantity || 0;
    throw new AppError(422, `Not enough stock. The current balance is ${balance} ${item.unit}.`, 'NOT_ENOUGH_STOCK', {
      quantity: `Not enough stock: ${balance} ${item.unit} available`,
      balance,
    });
  }
  let tx;
  try {
    tx = await StockTransaction.create({
      txId: await nextId('TX'),
      warehouse: warehouse._id,
      item: item._id,
      type,
      quantity,
      balanceAfter: level.quantity,
      reference,
      expiresAt,
      reversalOf,
      recordedBy: user.id,
      recordedByName: user.name,
    });
  } catch (err) {
    // The movement was not recorded, so the balance goes back to what it was.
    await InventoryLevel.updateOne({ _id: level._id }, { $inc: { quantity: type === 'in' ? -quantity : quantity } });
    if (err.code === 11000 && reversalOf) throw AppError.conflict('This transaction has already been reversed', 'ALREADY_REVERSED');
    throw err;
  }
  await audit.record({
    action: reversalOf ? 'stock.reversed' : `stock.${type}`,
    module: 'inventory',
    recordId: tx._id,
    actor: user,
    details: { txId: tx.txId, warehouse: warehouse.name, item: item.itemCode, type, quantity, balance: level.quantity, reference },
    req,
  });
  await realtime.publish('inventory', 'level_changed');
  return { tx, balance: level.quantity };
}

// Rules 1 and 2 of the stock-out decision table: own warehouse, and an active one.
async function loadManaged(warehouseId, { user, req }) {
  const warehouse = await Warehouse.findById(warehouseId);
  if (!warehouse) throw AppError.notFound('Warehouse not found');
  if (warehouse.manager.toString() !== user.id) {
    await audit.record({
      action: 'access.denied',
      module: 'inventory',
      recordId: warehouse._id,
      actor: user,
      outcome: 'failure',
      details: { warehouse: warehouse.name, reason: 'not the manager of this warehouse' },
      req,
    });
    throw AppError.forbidden('You are not authorized to record stock for this warehouse', 'NOT_WAREHOUSE_MANAGER');
  }
  if (!warehouse.active) throw AppError.conflict('This warehouse is inactive, so stock cannot be recorded', 'WAREHOUSE_INACTIVE');
  return warehouse;
}

/** Records a stock-in or stock-out. The checks follow the order of the report's decision table. */
async function recordTransaction(warehouseId, { item: itemText, quantity, type, reference, expiresAt }, ctx) {
  const warehouse = await loadManaged(warehouseId, ctx);
  const item = await findItem(itemText);
  if (!item) {
    const suggestions = itemText ? await matchItems(itemText.slice(0, 3)) : [];
    throw new AppError(404, 'Item not found in the catalogue', 'ITEM_NOT_FOUND', {
      item: 'Item not found in the catalogue',
      suggestions: suggestions.map(itemJson),
    });
  }
  const amount = Number(quantity);
  if (!Number.isInteger(amount) || amount <= 0 || amount > 10000000) {
    throw AppError.badRequest('Please correct the highlighted fields', { quantity: 'Quantity must be a whole number greater than 0' });
  }
  return save({ warehouse, item, type, quantity: amount, reference, expiresAt: type === 'in' ? expiresAt : undefined }, ctx);
}

/** Corrects a mistake with an opposite entry; the original stays in the history (WI-02). */
async function reverseTransaction(warehouseId, txId, reason, ctx) {
  const warehouse = await loadManaged(warehouseId, ctx);
  const original = await StockTransaction.findOne({ txId, warehouse: warehouse._id }).populate('item');
  if (!original) throw AppError.notFound('Transaction not found');
  if (original.reversalOf) throw AppError.conflict('A reversal cannot be reversed. Record a new transaction instead.');
  if (await StockTransaction.exists({ reversalOf: original._id })) {
    throw AppError.conflict('This transaction has already been reversed', 'ALREADY_REVERSED');
  }
  return save(
    {
      warehouse,
      item: original.item,
      type: original.type === 'in' ? 'out' : 'in',
      quantity: original.quantity,
      reference: `Reversal of ${original.txId}: ${reason}`,
      reversalOf: original._id,
    },
    ctx
  );
}

function levelJson(l, warehouse) {
  return {
    warehouseId: warehouse._id.toString(),
    warehouseName: warehouse.name,
    quantity: l.quantity,
    expiresAt: l.expiresAt || null,
    expiryFlag: expiryFlag(l.expiresAt, l.quantity),
    updatedAt: l.updatedAt,
  };
}

/** Stock per item per warehouse, plus totals per item across the warehouses shown (WI-03). */
async function levels(user, warehouseId) {
  const all = await visibleWarehouses(user);
  const chosen = warehouseId ? all.filter((w) => w._id.toString() === warehouseId) : all;
  if (warehouseId && !chosen.length) throw AppError.notFound('Warehouse not found');
  const byId = new Map(chosen.map((w) => [w._id.toString(), w]));
  const rows = await InventoryLevel.find({ warehouse: { $in: chosen.map((w) => w._id) } }).populate('item').lean();
  const list = rows
    .filter((r) => r.item)
    .map((r) => ({
      id: r._id.toString(),
      ...itemJson(r.item),
      ...levelJson(r, byId.get(r.warehouse.toString())),
      stockFlag: stockFlag(r.quantity, r.item.lowStockThreshold),
    }))
    .sort((a, b) => a.name.localeCompare(b.name) || a.warehouseName.localeCompare(b.warehouseName));

  const totals = new Map();
  for (const l of list) {
    const t = totals.get(l.itemCode) || { itemCode: l.itemCode, name: l.name, category: l.category, unit: l.unit, quantity: 0, warehouses: 0, updatedAt: l.updatedAt };
    t.quantity += l.quantity;
    t.warehouses += 1;
    if (l.updatedAt > t.updatedAt) t.updatedAt = l.updatedAt;
    totals.set(l.itemCode, t);
  }
  return {
    warehouses: all.map((w) => ({ id: w._id.toString(), name: w.name, active: w.active, canRecord: w.active && w.manager.toString() === user.id })),
    levels: list,
    totals: [...totals.values()],
  };
}

async function itemLevels(items, user) {
  const warehouses = await visibleWarehouses(user);
  const byId = new Map(warehouses.map((w) => [w._id.toString(), w]));
  const rows = await InventoryLevel.find({ item: { $in: items.map((i) => i._id) }, warehouse: { $in: warehouses.map((w) => w._id) } }).lean();
  return (item) =>
    rows
      .filter((r) => r.item.equals(item._id))
      .map((r) => ({ ...levelJson(r, byId.get(r.warehouse.toString())), stockFlag: stockFlag(r.quantity, item.lowStockThreshold) }));
}

/** Auto-suggest on item name and code, with stock, location and expiry for each match (WI-07). */
async function suggest(text, user) {
  const items = await matchItems(text);
  const levelsOf = await itemLevels(items, user);
  return items.map((i) => ({ ...itemJson(i), levels: levelsOf(i) }));
}

async function loadItem(code) {
  const item = await Item.findOne({ itemCode: code.toUpperCase() }).lean();
  if (!item) throw AppError.notFound('Item not found');
  return item;
}

async function itemRecord(code, user) {
  const item = await loadItem(code);
  return { ...itemJson(item), lowStockThreshold: item.lowStockThreshold, levels: (await itemLevels([item], user))(item) };
}

/** Every movement of an item, oldest first, in the warehouses this user may see (WI-08). */
async function history(code, { from, to, type }, user) {
  const item = await loadItem(code);
  const warehouses = await visibleWarehouses(user);
  const names = new Map(warehouses.map((w) => [w._id.toString(), w.name]));
  const filter = { item: item._id, warehouse: { $in: warehouses.map((w) => w._id) } };
  if (type) filter.type = type;
  const created = dateRange(from, to);
  if (created) filter.createdAt = created;
  const rows = await StockTransaction.find(filter).sort({ createdAt: 1, _id: 1 }).populate('reversalOf', 'txId').lean();
  const reversed = new Set((await StockTransaction.find({ reversalOf: { $in: rows.map((r) => r._id) } }).select('reversalOf').lean()).map((r) => r.reversalOf.toString()));
  return rows.map((r) => ({
    txId: r.txId,
    at: r.createdAt,
    type: r.type,
    quantity: r.quantity,
    balanceAfter: r.balanceAfter,
    unit: item.unit,
    warehouseId: r.warehouse.toString(),
    warehouseName: names.get(r.warehouse.toString()),
    reference: r.reference,
    userName: r.recordedByName,
    reversalOf: r.reversalOf?.txId || null,
    reversed: reversed.has(r._id.toString()),
  }));
}

module.exports = { VIEW_ROLES, visibleWarehouses, recordTransaction, reverseTransaction, levels, suggest, itemRecord, history };
