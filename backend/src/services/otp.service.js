// Email one-time password for multi-factor login (AC-04).
// - six-digit code sent after the password is accepted
// - expires after ten minutes
// - three wrong codes lock the challenge, and the user must log in again
const crypto = require('crypto');
const OtpCode = require('../models/OtpCode');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const { randomToken, hashToken, sixDigitCode } = require('../utils/tokens');
const mailer = require('./mailer');
const audit = require('./audit.service');

const OTP_TTL_MINUTES = 10;
const MAX_ATTEMPTS = 3;

function hashCode(challengeId, code) {
  return hashToken(`${challengeId}:${code}`);
}

function sameHash(a, b) {
  const ba = Buffer.from(a, 'hex');
  const bb = Buffer.from(b, 'hex');
  return ba.length === bb.length && crypto.timingSafeEqual(ba, bb);
}

/** Creates a challenge for the user and emails the code. Returns the public challenge details. */
async function issue(user, req) {
  // Only the newest code is valid.
  await OtpCode.updateMany({ user: user._id, status: 'pending' }, { status: 'expired' });

  const challengeId = randomToken(24);
  const code = sixDigitCode();
  const expiresAt = new Date(Date.now() + OTP_TTL_MINUTES * 60 * 1000);
  await OtpCode.create({ user: user._id, challengeId, codeHash: hashCode(challengeId, code), expiresAt });

  await mailer.sendMail({
    to: user.email,
    subject: 'Your ReliefGrid AI login code',
    text: `Your one-time login code is ${code}\n\nIt expires in ${OTP_TTL_MINUTES} minutes. If you did not try to log in, change your password.`,
  });

  await audit.record({ action: 'otp.sent', module: 'auth', recordId: user._id, actor: user, req });
  return { challengeId, expiresAt, maxAttempts: MAX_ATTEMPTS };
}

/** Checks a code. Resolves to the user on success; throws AppError otherwise. */
async function verify(challengeId, code, req) {
  const challenge = await OtpCode.findOne({ challengeId: String(challengeId) });
  if (!challenge) throw new AppError(400, 'This code is no longer valid. Please log in again.', 'OTP_INVALID_SESSION');

  const user = await User.findById(challenge.user);
  if (!user) throw new AppError(400, 'This code is no longer valid. Please log in again.', 'OTP_INVALID_SESSION');

  if (challenge.status === 'locked') {
    throw new AppError(423, 'Too many incorrect codes. Please log in again.', 'OTP_LOCKED');
  }
  if (challenge.status !== 'pending') {
    throw new AppError(400, 'This code is no longer valid. Please log in again.', 'OTP_INVALID_SESSION');
  }
  if (challenge.expiresAt.getTime() < Date.now()) {
    challenge.status = 'expired';
    await challenge.save();
    await audit.record({ action: 'otp.expired', module: 'auth', recordId: user._id, actor: user, outcome: 'failure', req });
    throw new AppError(400, 'This code has expired. Please log in again to get a new one.', 'OTP_EXPIRED');
  }

  if (!/^\d{6}$/.test(String(code)) || !sameHash(challenge.codeHash, hashCode(challenge.challengeId, code))) {
    challenge.attempts += 1;
    const remaining = MAX_ATTEMPTS - challenge.attempts;
    if (remaining <= 0) {
      challenge.status = 'locked';
      await challenge.save();
      await audit.record({ action: 'otp.locked', module: 'auth', recordId: user._id, actor: user, outcome: 'failure', req });
      throw new AppError(423, 'Too many incorrect codes. Please log in again.', 'OTP_LOCKED');
    }
    await challenge.save();
    await audit.record({ action: 'otp.failed', module: 'auth', recordId: user._id, actor: user, outcome: 'failure', details: { remaining }, req });
    throw new AppError(400, `Incorrect code. ${remaining} attempt${remaining === 1 ? '' : 's'} left.`, 'OTP_INCORRECT', { remaining });
  }

  challenge.status = 'used';
  await challenge.save();
  await audit.record({ action: 'otp.verified', module: 'auth', recordId: user._id, actor: user, req });
  return user;
}

module.exports = { issue, verify, OTP_TTL_MINUTES, MAX_ATTEMPTS };
