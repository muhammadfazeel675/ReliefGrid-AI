// Password reset by email link (AC-07, S1-27).
// - link sent straight away, valid for 24 hours, single use
// - complexity rules enforced
// - the current and the last five passwords cannot be reused
const express = require('express');
const rateLimit = require('express-rate-limit');
const config = require('../../config/env');
const User = require('../../models/User');
const PasswordResetToken = require('../../models/PasswordResetToken');
const AppError = require('../../utils/AppError');
const asyncHandler = require('../../utils/asyncHandler');
const audit = require('../../services/audit.service');
const mailer = require('../../services/mailer');
const { appLink } = require('../../services/emailTemplates');
const { randomToken, hashToken } = require('../../utils/tokens');
const { hashPassword, comparePassword } = require('../../utils/password');
const { validate } = require('../../middleware/validate');
const { ACCOUNT_STATUS } = require('../../config/roles');

const TOKEN_TTL_HOURS = 24;
const HISTORY_SIZE = 5;
const router = express.Router();

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: config.isTest ? 1000 : 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: { code: 'RATE_LIMITED', message: 'Too many requests. Please try again later.' } },
});

const tokenSchema = { type: 'string', required: true, pattern: /^[a-f0-9]{64}$/, patternMessage: 'The link is not valid' };

async function findValidToken(token) {
  const record = await PasswordResetToken.findOne({ tokenHash: hashToken(token) });
  if (!record || record.usedAt) {
    throw new AppError(400, 'This reset link is not valid or has already been used. Request a new one.', 'TOKEN_INVALID');
  }
  if (record.expiresAt.getTime() < Date.now()) {
    throw new AppError(400, 'This reset link has expired. Request a new one.', 'TOKEN_EXPIRED');
  }
  const user = await User.findById(record.user).select('+passwordHash +passwordHistory');
  if (!user) throw new AppError(400, 'This reset link is not valid.', 'TOKEN_INVALID');
  return { record, user };
}

router.post(
  '/request',
  limiter,
  validate({ body: { email: { type: 'email', required: true, label: 'Email' } } }),
  asyncHandler(async (req, res) => {
    const user = await User.findOne({ email: req.body.email });
    if (user && user.status === ACCOUNT_STATUS.ACTIVE) {
      await PasswordResetToken.updateMany({ user: user._id, usedAt: null }, { usedAt: new Date() });
      const token = randomToken();
      await PasswordResetToken.create({
        user: user._id,
        tokenHash: hashToken(token),
        expiresAt: new Date(Date.now() + TOKEN_TTL_HOURS * 60 * 60 * 1000),
      });
      await mailer.sendTemplate('passwordReset', user.email, {
        name: user.name,
        link: appLink(`/reset-password?token=${token}`),
      });
      await audit.record({ action: 'password.reset_requested', module: 'auth', recordId: user._id, actor: user, req });
    }
    res.json({ ok: true, message: 'If an active account uses this email, a reset link is on its way. Check your inbox.' });
  })
);

router.get(
  '/:token',
  validate({ params: { token: tokenSchema } }),
  asyncHandler(async (req, res) => {
    const { user } = await findValidToken(req.params.token);
    res.json({ valid: true, email: user.email });
  })
);

router.post(
  '/confirm',
  limiter,
  validate({ body: { token: tokenSchema, password: { type: 'password', required: true, label: 'New password' } } }),
  asyncHandler(async (req, res) => {
    const { record, user } = await findValidToken(req.body.token);
    const previous = [user.passwordHash, ...(user.passwordHistory || [])].filter(Boolean);
    for (const hash of previous) {
      if (await comparePassword(req.body.password, hash)) {
        throw AppError.badRequest('You cannot reuse a previous password. Please choose a new one.', {
          password: 'You cannot reuse a previous password',
        });
      }
    }
    if (user.passwordHash) user.passwordHistory = [user.passwordHash, ...(user.passwordHistory || [])].slice(0, HISTORY_SIZE);
    user.passwordHash = await hashPassword(req.body.password);
    await user.save();
    record.usedAt = new Date();
    await record.save();
    await audit.record({ action: 'password.reset', module: 'auth', recordId: user._id, actor: user, req });
    await mailer.sendTemplate('passwordChanged', user.email, { name: user.name });
    res.json({ ok: true, message: 'Your password has been changed. You can now log in.' });
  })
);

module.exports = { basePath: '/password-reset', router, TOKEN_TTL_HOURS };
