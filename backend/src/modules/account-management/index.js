// Suspend, reactivate and change the role of accounts (AC-06, S1-33, S1-34, S1-38).
// Records are never deleted. Suspension blocks the next request at once; a role change
// applies when the user next logs in.
const express = require('express');
const User = require('../../models/User');
const AppError = require('../../utils/AppError');
const asyncHandler = require('../../utils/asyncHandler');
const audit = require('../../services/audit.service');
const { validate } = require('../../middleware/validate');
const { authenticate, authorize } = require('../../middleware/auth');
const { ROLES, ALL_ROLES, ACCOUNT_STATUS } = require('../../config/roles');

const router = express.Router();
// Applied per route, not with router.use: this router shares /api/users with the accounts
// module, and router-wide middleware would also block the account list for NGO admins.
const adminOnly = [authenticate, authorize(ROLES.SYSTEM_ADMIN)];

const idParam = { params: { id: { type: 'objectId', required: true } } };

async function loadTarget(req) {
  const user = await User.findById(req.params.id);
  if (!user) throw AppError.notFound('Account not found');
  if (user._id.toString() === req.user.id) {
    throw AppError.badRequest('You cannot change your own account status or role');
  }
  return user;
}

router.patch(
  '/:id/status',
  adminOnly,
  validate({
    ...idParam,
    body: {
      status: { type: 'enum', values: [ACCOUNT_STATUS.ACTIVE, ACCOUNT_STATUS.SUSPENDED], required: true, label: 'Status' },
      reason: { type: 'string', max: 300, label: 'Reason' },
    },
  }),
  asyncHandler(async (req, res) => {
    const user = await loadTarget(req);
    const { status, reason } = req.body;
    if (status === ACCOUNT_STATUS.ACTIVE && !user.emailVerifiedAt) {
      throw AppError.badRequest('This account has not verified its email yet, so it cannot be activated');
    }
    const previous = user.status;
    if (previous === status) return res.json({ user: user.toSafeJSON() });
    user.status = status;
    await user.save();
    await audit.record({
      action: status === ACCOUNT_STATUS.SUSPENDED ? 'account.suspended' : 'account.reactivated',
      module: 'accounts',
      recordId: user._id,
      actor: req.user,
      details: { email: user.email, from: previous, to: status, reason },
      req,
    });
    return res.json({ user: user.toSafeJSON() });
  })
);

router.patch(
  '/:id/role',
  adminOnly,
  validate({ ...idParam, body: { role: { type: 'enum', values: ALL_ROLES, required: true, label: 'Role' } } }),
  asyncHandler(async (req, res) => {
    const user = await loadTarget(req);
    const previous = user.role;
    if (previous === req.body.role) return res.json({ user: user.toSafeJSON() });
    user.role = req.body.role;
    await user.save();
    await audit.record({
      action: 'account.role_changed',
      module: 'accounts',
      recordId: user._id,
      actor: req.user,
      details: { email: user.email, from: previous, to: user.role },
      req,
    });
    return res.json({ user: user.toSafeJSON(), message: 'The new role applies the next time this user logs in.' });
  })
);

module.exports = { basePath: '/users', router };
