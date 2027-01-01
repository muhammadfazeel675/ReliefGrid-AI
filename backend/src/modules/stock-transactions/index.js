// Stock-in, stock-out and reversals (WI-02, S2-17, S2-19). There is no edit or delete endpoint.
const express = require('express');
const service = require('../../services/inventory.service');
const asyncHandler = require('../../utils/asyncHandler');
const { validate } = require('../../middleware/validate');
const { authenticate, authorize } = require('../../middleware/auth');
const { ROLES } = require('../../config/roles');
const { TRANSACTION_TYPES } = require('../../config/operations');

const router = express.Router();
const managerOnly = [authenticate, authorize(ROLES.WAREHOUSE_MANAGER)];
const params = { id: { type: 'objectId', required: true, label: 'Warehouse' }, txId: { type: 'string', max: 30 } };

function send(res, { tx, balance }) {
  res.status(201).json({ transaction: { txId: tx.txId, type: tx.type, quantity: tx.quantity, at: tx.createdAt }, balance });
}

router.post(
  '/:id/transactions',
  managerOnly,
  validate({
    params,
    // Item and quantity are checked by the service, after the warehouse checks.
    body: {
      type: { type: 'enum', values: TRANSACTION_TYPES, required: true, label: 'Transaction type' },
      item: { type: 'string', max: 120, default: '', label: 'Item' },
      quantity: { type: 'string', max: 20, default: '', label: 'Quantity' },
      reference: { type: 'string', required: true, max: 200, label: 'Reference' },
      expiresAt: { type: 'date', label: 'Expiry date' },
    },
  }),
  asyncHandler(async (req, res) => {
    send(res, await service.recordTransaction(req.params.id, req.body, { user: req.user, req }));
  })
);

router.post(
  '/:id/transactions/:txId/reverse',
  managerOnly,
  validate({ params, body: { reason: { type: 'string', required: true, min: 3, max: 150, label: 'Reason' } } }),
  asyncHandler(async (req, res) => {
    send(res, await service.reverseTransaction(req.params.id, req.params.txId, req.body.reason, { user: req.user, req }));
  })
);

module.exports = { basePath: '/warehouses', router };
