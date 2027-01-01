// Relief request record: details, verification, assignment and coordinator notes
// (RR-06, RR-10, S2-31, S2-35, S2-36). Loaded after "requests", so /stats is matched first.
const express = require('express');
const service = require('../../services/reliefRequest.service');
const AppError = require('../../utils/AppError');
const asyncHandler = require('../../utils/asyncHandler');
const { validate } = require('../../middleware/validate');
const { authenticate, authorize } = require('../../middleware/auth');
const { ADMIN_ROLES } = require('../../config/roles');

const router = express.Router();
const canView = [authenticate, authorize(service.VIEW_ROLES)];
const adminOnly = [authenticate, authorize(ADMIN_ROLES)];

async function send(req, res, status = 200) {
  res.status(status).json({ request: service.serializeDetail(await service.load(req.params.referenceNo, req.user)) });
}

router.get('/:referenceNo', canView, asyncHandler((req, res) => send(req, res)));

router.patch(
  '/:referenceNo/verify',
  adminOnly,
  asyncHandler(async (req, res) => {
    await service.verify(await service.load(req.params.referenceNo, req.user), { user: req.user, req });
    await send(req, res);
  })
);

router.get(
  '/:referenceNo/coordinators',
  adminOnly,
  asyncHandler(async (req, res) => {
    res.json({ coordinators: await service.availableCoordinators(await service.load(req.params.referenceNo, req.user)) });
  })
);

router.patch(
  '/:referenceNo/assign',
  adminOnly,
  validate({ body: { coordinatorId: { type: 'objectId', required: true, label: 'Coordinator' } } }),
  asyncHandler(async (req, res) => {
    await service.assign(await service.load(req.params.referenceNo, req.user), req.body.coordinatorId, { user: req.user, req });
    await send(req, res);
  })
);

router.post(
  '/:referenceNo/notes',
  canView,
  validate({ body: { text: { type: 'text', max: 2000, label: 'Note' } } }),
  asyncHandler(async (req, res) => {
    if (!req.body.text) throw AppError.badRequest('Note cannot be empty', { text: 'Note cannot be empty' });
    await service.addNote(await service.load(req.params.referenceNo, req.user), req.body.text, { user: req.user, req });
    await send(req, res, 201);
  })
);

module.exports = { basePath: '/requests', router };
