// Email verification and account activation (AC-03, S1-25).
// - a link is emailed when an account is created
// - the link expires after 24 hours and works once
// - unverified accounts cannot log in (checked by the login API)
// - the user can ask for a new link
const express = require('express');
const rateLimit = require('express-rate-limit');
const config = require('../../config/env');
const User = require('../../models/User');
const VerificationToken = require('../../models/VerificationToken');
const AppError = require('../../utils/AppError');
const asyncHandler = require('../../utils/asyncHandler');
const audit = require('../../services/audit.service');
const mailer = require('../../services/mailer');
const { appLink } = require('../../services/emailTemplates');
const { bus } = require('../../utils/events');
const { randomToken, hashToken } = require('../../utils/tokens');
const { hashPassword } = require('../../utils/password');
const { validate } = require('../../middleware/validate');
const { ACCOUNT_STATUS } = require('../../config/roles');

const TOKEN_TTL_HOURS = 24;
const router = express.Router();

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: config.isTest ? 1000 : 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: { code: 'RATE_LIMITED', message: 'Too many requests. Please try again later.' } },
});

async function sendVerification(user, req) {
  // Older links stop working once a new one is sent.
  await VerificationToken.updateMany({ user: user._id, usedAt: null }, { usedAt: new Date() });
  const token = randomToken();
  await VerificationToken.create({
    user: user._id,
    tokenHash: hashToken(token),
    expiresAt: new Date(Date.now() + TOKEN_TTL_HOURS * 60 * 60 * 1000),
  });
  await mailer.sendTemplate('verifyEmail', user.email, {
    name: user.name,
    link: appLink(`/verify-email?token=${token}`),
  });
  await audit.record({ action: 'verification.sent', module: 'accounts', recordId: user._id, actor: req?.user, details: { email: user.email }, req });
}

async function findValidToken(token) {
  const record = await VerificationToken.findOne({ tokenHash: hashToken(token) });
  if (!record || record.usedAt) {
    throw new AppError(400, 'This verification link is not valid or has already been used.', 'TOKEN_INVALID');
  }
  if (record.expiresAt.getTime() < Date.now()) {
    throw new AppError(400, 'This verification link has expired. Request a new one below.', 'TOKEN_EXPIRED');
  }
  const user = await User.findById(record.user);
  if (!user) throw new AppError(400, 'This verification link is not valid.', 'TOKEN_INVALID');
  return { record, user };
}

const tokenSchema = { type: 'string', required: true, pattern: /^[a-f0-9]{64}$/, patternMessage: 'The link is not valid' };

router.get(
  '/:token',
  validate({ params: { token: tokenSchema } }),
  asyncHandler(async (req, res) => {
    const { user } = await findValidToken(req.params.token);
    res.json({ valid: true, name: user.name, email: user.email });
  })
);

router.post(
  '/activate',
  limiter,
  validate({ body: { token: tokenSchema, password: { type: 'password', required: true, label: 'Password' } } }),
  asyncHandler(async (req, res) => {
    const { record, user } = await findValidToken(req.body.token);
    user.passwordHash = await hashPassword(req.body.password);
    user.emailVerifiedAt = new Date();
    if (user.status === ACCOUNT_STATUS.PENDING) user.status = ACCOUNT_STATUS.ACTIVE;
    await user.save();
    record.usedAt = new Date();
    await record.save();
    await audit.record({ action: 'account.verified', module: 'accounts', recordId: user._id, actor: user, req });
    res.json({ ok: true, message: 'Your email is verified and your password is set. You can now log in.' });
  })
);

router.post(
  '/resend',
  limiter,
  validate({ body: { email: { type: 'email', required: true, label: 'Email' } } }),
  asyncHandler(async (req, res) => {
    const user = await User.findOne({ email: req.body.email });
    if (user && user.status === ACCOUNT_STATUS.PENDING) await sendVerification(user, req);
    // Same answer either way, so the endpoint cannot be used to discover accounts.
    res.json({ ok: true, message: 'If an unverified account uses this email, a new verification link has been sent.' });
  })
);

function setup() {
  if (bus.listeners('user.created').some((l) => l.name === 'sendVerificationOnCreate')) return;
  bus.on('user.created', async function sendVerificationOnCreate({ user, req }) {
    await sendVerification(user, req);
  });
}

module.exports = { basePath: '/verification', router, setup, sendVerification, TOKEN_TTL_HOURS };
