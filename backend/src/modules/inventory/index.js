// Inventory dashboard (WI-03, S2-20): stock per warehouse and totals per item.
const express = require('express');
const service = require('../../services/inventory.service');
const asyncHandler = require('../../utils/asyncHandler');
const { validate } = require('../../middleware/validate');
const { authenticate, authorize } = require('../../middleware/auth');

const router = express.Router();

router.get(
  '/',
  authenticate,
  authorize(service.VIEW_ROLES),
  validate({ query: { warehouse: { type: 'objectId', label: 'Warehouse' } } }),
  asyncHandler(async (req, res) => {
    res.json(await service.levels(req.user, req.validatedQuery.warehouse));
  })
);

module.exports = { basePath: '/inventory', router };
