// Audit log viewer API (AC-09, S1-8 and S1-11): filter by user, date, action and module,
// paginate, and export as CSV. There are deliberately no update or delete endpoints.
const express = require('express');
const AuditLog = require('../../models/AuditLog');
const asyncHandler = require('../../utils/asyncHandler');
const audit = require('../../services/audit.service');
const { validate } = require('../../middleware/validate');
const { authenticate, authorize } = require('../../middleware/auth');
const { ROLES } = require('../../config/roles');

const router = express.Router();
router.use(authenticate, authorize(ROLES.SYSTEM_ADMIN));

const filterQuery = {
  user: { type: 'string', max: 254 },
  action: { type: 'string', max: 100 },
  module: { type: 'string', max: 100 },
  recordId: { type: 'string', max: 100 },
  outcome: { type: 'enum', values: ['success', 'failure'] },
  from: { type: 'date' },
  to: { type: 'string', max: 30 },
};

router.get(
  '/',
  validate({
    query: {
      ...filterQuery,
      page: { type: 'integer', min: 1, default: 1 },
      limit: { type: 'enum', values: ['10', '25', '50', '100'], default: '25' },
    },
  }),
  asyncHandler(async (req, res) => {
    const { page, limit, ...filters } = req.validatedQuery;
    const result = await audit.query(filters, { page, limit: Number(limit) });
    res.json(result);
  })
);

router.get(
  '/facets',
  asyncHandler(async (_req, res) => {
    const [modules, actions] = await Promise.all([AuditLog.distinct('module'), AuditLog.distinct('action')]);
    res.json({ modules: modules.sort(), actions: actions.sort() });
  })
);

router.get(
  '/export',
  validate({ query: filterQuery }),
  asyncHandler(async (req, res) => {
    const csv = await audit.exportCsv(req.validatedQuery);
    await audit.record({ action: 'audit.exported', module: 'audit', actor: req.user, details: req.validatedQuery, req });
    const stamp = new Date().toISOString().slice(0, 10);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="audit-log-${stamp}.csv"`);
    const BOM = String.fromCharCode(0xfeff); // lets Excel detect UTF-8
    res.send(BOM + csv);
  })
);

module.exports = { basePath: '/audit-logs', router };
