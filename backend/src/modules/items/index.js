// Item search with auto-suggest, item record and transaction history
// (WI-07, WI-08, S2-22, S2-23, S2-24).
const express = require('express');
const service = require('../../services/inventory.service');
const audit = require('../../services/audit.service');
const asyncHandler = require('../../utils/asyncHandler');
const { dateRangeRules } = require('../../utils/search');
const { validate } = require('../../middleware/validate');
const { authenticate, authorize } = require('../../middleware/auth');
const { TRANSACTION_TYPES } = require('../../config/operations');

const router = express.Router();
const canView = [authenticate, authorize(service.VIEW_ROLES)];
const historyFilters = validate({ query: { type: { type: 'enum', values: TRANSACTION_TYPES }, ...dateRangeRules } });

router.get(
  '/suggest',
  canView,
  validate({ query: { q: { type: 'string', required: true, min: 2, max: 60, label: 'Search text' } } }),
  asyncHandler(async (req, res) => {
    res.json({ items: await service.suggest(req.validatedQuery.q, req.user) });
  })
);

router.get(
  '/:code',
  canView,
  asyncHandler(async (req, res) => {
    res.json({ item: await service.itemRecord(req.params.code, req.user) });
  })
);

router.get(
  '/:code/history',
  canView,
  historyFilters,
  asyncHandler(async (req, res) => {
    res.json({ transactions: await service.history(req.params.code, req.validatedQuery, req.user) });
  })
);

router.get(
  '/:code/history/export',
  canView,
  historyFilters,
  asyncHandler(async (req, res) => {
    const rows = await service.history(req.params.code, req.validatedQuery, req.user);
    const csv = audit.toCsv(rows, [
      { label: 'Timestamp', get: (r) => new Date(r.at).toISOString() },
      { label: 'Transaction', get: (r) => r.txId },
      { label: 'Type', get: (r) => (r.type === 'in' ? 'Stock-in' : 'Stock-out') },
      { label: 'Quantity', get: (r) => r.quantity },
      { label: 'Unit', get: (r) => r.unit },
      { label: 'Balance after', get: (r) => r.balanceAfter },
      { label: 'Warehouse', get: (r) => r.warehouseName },
      { label: 'Reference', get: (r) => r.reference },
      { label: 'User', get: (r) => r.userName },
    ]);
    const code = req.params.code.toUpperCase().replace(/[^A-Z0-9-]/g, '');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${code}-history.csv"`);
    res.send(csv);
  })
);

module.exports = { basePath: '/items', router };
