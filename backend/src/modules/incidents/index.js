// Incident records: create, list, open, adjust the score and assign staff
// (IM-01, IM-02, IM-07, IM-08, IM-09).
const express = require('express');
const service = require('../../services/incident.service');
const asyncHandler = require('../../utils/asyncHandler');
const { dateRangeRules } = require('../../utils/search');
const { coordinateRules } = require('../../models/plugins/geoPoint');
const { validate } = require('../../middleware/validate');
const { authenticate, authorize } = require('../../middleware/auth');
const { ROLES, ADMIN_ROLES } = require('../../config/roles');
const { INCIDENT_TYPES, SEVERITIES, REMOTENESS, INCIDENT_STATUSES } = require('../../config/operations');

const router = express.Router();
const canView = [authenticate, authorize(service.VIEW_ROLES)];
const adminOnly = [authenticate, authorize(ADMIN_ROLES)];

async function send(req, res, incidentId, status = 200) {
  res.status(status).json({ incident: service.serialize(await service.load(incidentId, req.user)) });
}

router.post(
  '/',
  adminOnly,
  validate({
    body: {
      type: { type: 'enum', values: INCIDENT_TYPES, required: true, label: 'Incident type' },
      locationText: { type: 'string', required: true, min: 2, max: 200, label: 'Location' },
      ...coordinateRules(true),
      description: { type: 'text', max: 3000, label: 'Description' },
      severity: { type: 'enum', values: SEVERITIES, required: true, label: 'Severity' },
      affectedPopulation: { type: 'integer', required: true, min: 0, max: 100000000, label: 'People affected' },
      injuriesReported: { type: 'boolean', default: false, label: 'Injuries reported' },
      remoteness: { type: 'enum', values: REMOTENESS, required: true, label: 'Access to the area' },
    },
  }),
  asyncHandler(async (req, res) => {
    const incident = await service.create(req.body, { user: req.user, req });
    await send(req, res, incident.incidentId, 201);
  })
);

router.get(
  '/',
  canView,
  validate({
    query: {
      q: { type: 'string', max: 100 },
      type: { type: 'enum', values: INCIDENT_TYPES },
      severity: { type: 'enum', values: SEVERITIES },
      status: { type: 'enum', values: INCIDENT_STATUSES },
      location: { type: 'string', max: 100 },
      archived: { type: 'boolean', default: false },
      ...dateRangeRules,
    },
  }),
  asyncHandler(async (req, res) => {
    const { items, total } = await service.search(req.validatedQuery, req.user);
    res.json({ incidents: items.map(service.serialize), total });
  })
);

router.get('/:incidentId', canView, asyncHandler((req, res) => send(req, res, req.params.incidentId)));

router.patch(
  '/:incidentId/severity',
  authenticate,
  authorize(ADMIN_ROLES, ROLES.FIELD_COORDINATOR),
  validate({
    body: {
      level: { type: 'enum', values: SEVERITIES, required: true, label: 'New level' },
      reason: { type: 'string', required: true, min: 3, max: 500, label: 'Reason' },
    },
  }),
  asyncHandler(async (req, res) => {
    const incident = await service.load(req.params.incidentId, req.user);
    await service.overrideScore(incident, req.body, { user: req.user, req });
    await send(req, res, incident.incidentId);
  })
);

router.post(
  '/:incidentId/assignments',
  adminOnly,
  validate({ body: { userIds: { type: 'array', required: true, min: 1, max: 50, items: { type: 'objectId' }, label: 'People' } } }),
  asyncHandler(async (req, res) => {
    const incident = await service.load(req.params.incidentId, req.user);
    await service.assignUsers(incident, req.body.userIds, { user: req.user, req });
    await send(req, res, incident.incidentId);
  })
);

router.delete(
  '/:incidentId/assignments/:userId',
  adminOnly,
  asyncHandler(async (req, res) => {
    const incident = await service.load(req.params.incidentId, req.user);
    await service.removeUser(incident, req.params.userId, { user: req.user, req });
    await send(req, res, incident.incidentId);
  })
);

module.exports = { basePath: '/incidents', router };
