// Account creation and listing (AC-01, S1-5).
// Only a System Administrator creates accounts. The new account waits for email verification;
// the verification module listens for "user.created" and sends the link.
const express = require('express');
const User = require('../../models/User');
const AppError = require('../../utils/AppError');
const asyncHandler = require('../../utils/asyncHandler');
const audit = require('../../services/audit.service');
const { emitAsync } = require('../../utils/events');
const { validate } = require('../../middleware/validate');
const { authenticate, authorize } = require('../../middleware/auth');
const { ROLES, ALL_ROLES, ADMIN_ROLES, ACCOUNT_STATUS } = require('../../config/roles');

const router = express.Router();

const createSchema = {
  body: {
    name: { type: 'string', required: true, min: 2, max: 100, label: 'Name' },
    email: { type: 'email', required: true, label: 'Email' },
    role: { type: 'enum', values: ALL_ROLES, required: true, label: 'Role' },
    organization: { type: 'string', required: true, min: 2, max: 150, label: 'Organization' },
    phone: { type: 'string', max: 30, pattern: /^[+0-9 ()-]*$/, patternMessage: 'Phone may only contain digits, spaces and + ( ) -', label: 'Phone' },
  },
};

router.post(
  '/',
  authenticate,
  authorize(ROLES.SYSTEM_ADMIN),
  validate(createSchema),
  asyncHandler(async (req, res) => {
    const exists = await User.exists({ email: req.body.email });
    if (exists) {
      await audit.record({
        action: 'account.create_rejected',
        module: 'accounts',
        actor: req.user,
        outcome: 'failure',
        details: { email: req.body.email, reason: 'duplicate email' },
        req,
      });
      throw AppError.conflict('An account with this email already exists', 'DUPLICATE_EMAIL');
    }

    const user = await User.create({ ...req.body, status: ACCOUNT_STATUS.PENDING, createdBy: req.user.id });
    await audit.record({
      action: 'account.created',
      module: 'accounts',
      recordId: user._id,
      actor: req.user,
      details: { email: user.email, role: user.role, organization: user.organization },
      req,
    });
    await emitAsync('user.created', { user, req });
    res.status(201).json({ user: user.toSafeJSON() });
  })
);

const listSchema = {
  query: {
    search: { type: 'string', max: 100 },
    role: { type: 'enum', values: ALL_ROLES },
    status: { type: 'enum', values: Object.values(ACCOUNT_STATUS) },
  },
};

function escapeRegex(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

router.get(
  '/',
  authenticate,
  authorize(ADMIN_ROLES),
  validate(listSchema),
  asyncHandler(async (req, res) => {
    const { search, role, status } = req.validatedQuery;
    const filter = {};
    if (role) filter.role = role;
    if (status) filter.status = status;
    if (search) {
      const re = new RegExp(escapeRegex(search), 'i');
      filter.$or = [{ name: re }, { email: re }, { organization: re }];
    }
    const users = await User.find(filter).sort({ createdAt: -1 }).limit(1000);
    res.json({ users: users.map((u) => u.toSafeJSON()) });
  })
);

router.get(
  '/:id',
  authenticate,
  authorize(ADMIN_ROLES),
  validate({ params: { id: { type: 'objectId', required: true } } }),
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.params.id);
    if (!user) throw AppError.notFound('Account not found');
    res.json({ user: user.toSafeJSON() });
  })
);

module.exports = { basePath: '/users', router, escapeRegex };
