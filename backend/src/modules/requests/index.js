// Relief request queue, dashboard counts and list (RR-05, RR-09, S2-13, S2-33).
const express = require('express');
const service = require('../../services/reliefRequest.service');
const asyncHandler = require('../../utils/asyncHandler');
const { dateRangeRules } = require('../../utils/search');
const { validate } = require('../../middleware/validate');
const { authenticate, authorize } = require('../../middleware/auth');
const { NEED_TYPES, REQUEST_STATUSES, SEVERITIES } = require('../../config/operations');

const router = express.Router();
const canView = [authenticate, authorize(service.VIEW_ROLES)];

const filters = validate({
  query: {
    q: { type: 'string', max: 100 },
    needType: { type: 'enum', values: NEED_TYPES },
    urgency: { type: 'enum', values: SEVERITIES },
    status: { type: 'enum', values: REQUEST_STATUSES },
    incident: { type: 'string', max: 30 },
    coordinator: { type: 'objectId' },
    location: { type: 'string', max: 100 },
    ...dateRangeRules,
  },
});

router.get(
  '/',
  canView,
  filters,
  asyncHandler(async (req, res) => {
    const { items, total } = await service.search(req.validatedQuery, req.user);
    res.json({ requests: items.map(service.serialize), total });
  })
);

router.get(
  '/stats',
  canView,
  filters,
  asyncHandler(async (req, res) => {
    res.json(await service.statusCounts(req.validatedQuery, req.user));
  })
);

module.exports = { basePath: '/requests', router };
