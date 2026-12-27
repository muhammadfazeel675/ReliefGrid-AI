// Incident lifecycle (IM-03, S2-27): Reported -> Active -> Contained -> Resolved, one step at a time.
const express = require('express');
const service = require('../../services/incident.service');
const asyncHandler = require('../../utils/asyncHandler');
const { validate } = require('../../middleware/validate');
const { authenticate, authorize } = require('../../middleware/auth');
const { ADMIN_ROLES } = require('../../config/roles');
const { INCIDENT_STATUSES } = require('../../config/operations');

const router = express.Router();

router.patch(
  '/:incidentId/status',
  authenticate,
  authorize(ADMIN_ROLES),
  validate({ body: { status: { type: 'enum', values: INCIDENT_STATUSES, required: true, label: 'Status' } } }),
  asyncHandler(async (req, res) => {
    const incident = await service.load(req.params.incidentId, req.user);
    await service.changeStatus(incident, req.body.status, { user: req.user, req });
    res.json({ incident: service.serialize(await service.load(incident.incidentId, req.user)) });
  })
);

module.exports = { basePath: '/incidents', router };
