// Announcement board (RA-05, S1-46). Everyone logged in can read; only NGO and system
// administrators can post. Expired announcements are served as the archive.
const express = require('express');
const Announcement = require('../../models/Announcement');
const AppError = require('../../utils/AppError');
const asyncHandler = require('../../utils/asyncHandler');
const audit = require('../../services/audit.service');
const { validate } = require('../../middleware/validate');
const { authenticate, authorize } = require('../../middleware/auth');
const { ADMIN_ROLES } = require('../../config/roles');

const router = express.Router();
router.use(authenticate);

function serialize(a) {
  return {
    id: a._id.toString(),
    title: a.title,
    body: a.body,
    expiresAt: a.expiresAt || null,
    postedByName: a.postedByName,
    createdAt: a.createdAt,
  };
}

router.get(
  '/',
  validate({ query: { archived: { type: 'boolean', default: false } } }),
  asyncHandler(async (req, res) => {
    const now = new Date();
    const filter = req.validatedQuery.archived
      ? { expiresAt: { $lte: now } }
      : { $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }] };
    const items = await Announcement.find(filter).sort({ createdAt: -1 }).limit(100).lean();
    res.json({ announcements: items.map(serialize) });
  })
);

router.post(
  '/',
  authorize(ADMIN_ROLES),
  validate({
    body: {
      title: { type: 'string', required: true, min: 3, max: 150, label: 'Title' },
      body: { type: 'text', required: true, min: 3, max: 5000, label: 'Message' },
      expiresAt: { type: 'date', label: 'Expiry date' },
    },
  }),
  asyncHandler(async (req, res) => {
    if (req.body.expiresAt && req.body.expiresAt.getTime() <= Date.now()) {
      throw AppError.badRequest('The expiry date must be in the future', { expiresAt: 'The expiry date must be in the future' });
    }
    const a = await Announcement.create({ ...req.body, postedBy: req.user.id, postedByName: req.user.name });
    await audit.record({ action: 'announcement.posted', module: 'announcements', recordId: a._id, actor: req.user, details: { title: a.title }, req });
    res.status(201).json({ announcement: serialize(a) });
  })
);

module.exports = { basePath: '/announcements', router };
