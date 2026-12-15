// Login with email and password, then email OTP, then a JWT session (AC-02, AC-04, S1-13, S1-15).
const express = require('express');
const bcrypt = require('bcryptjs');
const rateLimit = require('express-rate-limit');
const config = require('../../config/env');
const User = require('../../models/User');
const AppError = require('../../utils/AppError');
const asyncHandler = require('../../utils/asyncHandler');
const audit = require('../../services/audit.service');
const otp = require('../../services/otp.service');
const session = require('../../services/session.service');
const { validate } = require('../../middleware/validate');
const { authenticate, SUSPENDED_MESSAGE } = require('../../middleware/auth');
const { ACCOUNT_STATUS, ROLE_LABELS } = require('../../config/roles');

const router = express.Router();

const GENERIC_LOGIN_ERROR = 'Incorrect email or password';
// A real bcrypt hash used when the email is unknown, so both cases take the same time.
const DUMMY_HASH = bcrypt.hashSync('reliefgrid-timing-dummy', 10);

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: config.isTest ? 1000 : 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: { code: 'RATE_LIMITED', message: 'Too many login attempts. Please wait 15 minutes and try again.' } },
});

async function logFailedLogin(req, email, reason, user) {
  await audit.record({
    action: 'login.failed',
    module: 'auth',
    recordId: user?._id,
    actor: user ? { id: user._id, email: user.email, role: user.role } : { email },
    outcome: 'failure',
    details: { reason },
    req,
  });
}

router.post(
  '/login',
  loginLimiter,
  validate({
    body: {
      email: { type: 'email', required: true, label: 'Email' },
      password: { type: 'password', required: true, checkStrength: false, label: 'Password' },
    },
  }),
  asyncHandler(async (req, res) => {
    const { email, password } = req.body;
    const user = await User.findOne({ email }).select('+passwordHash');
    const ok = await bcrypt.compare(password, user?.passwordHash || DUMMY_HASH);

    if (!user || !user.passwordHash || !ok) {
      await logFailedLogin(req, email, user ? 'wrong password' : 'unknown email', user);
      throw new AppError(401, GENERIC_LOGIN_ERROR, 'INVALID_CREDENTIALS');
    }
    if (user.status === ACCOUNT_STATUS.PENDING) {
      await logFailedLogin(req, email, 'email not verified', user);
      throw AppError.forbidden('Please verify your email address before logging in. Check your inbox for the verification link.', 'EMAIL_NOT_VERIFIED');
    }
    if (user.status === ACCOUNT_STATUS.SUSPENDED) {
      await logFailedLogin(req, email, 'account suspended', user);
      throw AppError.forbidden(SUSPENDED_MESSAGE, 'ACCOUNT_SUSPENDED');
    }

    const challenge = await otp.issue(user, req);
    res.json({ mfaRequired: true, ...challenge, email: user.email });
  })
);

router.post(
  '/otp/verify',
  loginLimiter,
  validate({
    body: {
      challengeId: { type: 'string', required: true, max: 100 },
      code: { type: 'string', required: true, pattern: /^\d{6}$/, patternMessage: 'Enter the six-digit code', label: 'Code' },
    },
  }),
  asyncHandler(async (req, res) => {
    const user = await otp.verify(req.body.challengeId, req.body.code, req);
    if (user.status !== ACCOUNT_STATUS.ACTIVE) throw AppError.forbidden(SUSPENDED_MESSAGE, 'ACCOUNT_SUSPENDED');

    user.lastLoginAt = new Date();
    await user.save();
    const { expiresAt } = session.start(res, user);
    await audit.record({ action: 'login.success', module: 'auth', recordId: user._id, actor: user, req });
    res.json({ user: { ...user.toSafeJSON(), roleLabel: ROLE_LABELS[user.role] }, expiresAt });
  })
);

// Slides the 30-minute session forward while the user is active (AC-05).
router.post(
  '/refresh',
  authenticate,
  asyncHandler(async (req, res) => {
    const { expiresAt } = session.start(res, { ...req.user, role: req.user.role });
    res.json({ expiresAt });
  })
);

router.post(
  '/logout',
  asyncHandler(async (req, res) => {
    session.end(res);
    if (req.body?.reason === 'inactivity') {
      await audit.record({ action: 'logout.inactivity', module: 'auth', req });
    }
    res.json({ ok: true });
  })
);

router.get(
  '/me',
  authenticate,
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.user.id);
    // The role comes from the session, so a role change shows after the next login (AC-06).
    res.json({
      user: { ...user.toSafeJSON(), role: req.user.role, roleLabel: ROLE_LABELS[req.user.role] },
      session: req.session,
    });
  })
);

module.exports = { basePath: '/auth', router, GENERIC_LOGIN_ERROR };
