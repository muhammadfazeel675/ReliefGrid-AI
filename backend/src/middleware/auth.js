// Authentication and role-based authorization middleware (UX-04, NFR-06).
const jwt = require('jsonwebtoken');
const config = require('../config/env');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const audit = require('../services/audit.service');
const { ACCOUNT_STATUS } = require('../config/roles');

const SESSION_COOKIE = 'rg_session';
const SUSPENDED_MESSAGE =
  'Your account has been suspended. Please contact your system administrator.';

function readToken(req) {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) return header.slice(7);
  return req.cookies?.[SESSION_COOKIE] || null;
}

async function denied(req, status, reason) {
  // The portal asks "who am I?" on every page load; a visitor who is simply not logged in yet
  // is not a security event.
  if (reason === 'missing token' && req.method === 'GET' && req.originalUrl === '/api/auth/me') return;
  await audit.record({
    action: status === 401 ? 'access.unauthenticated' : 'access.denied',
    module: 'security',
    actor: req.user,
    outcome: 'failure',
    details: { method: req.method, path: req.originalUrl, reason },
    req,
  });
}

// Requires a valid session. Loads the account so a suspension takes effect at once, while the
// role is taken from the session token so role changes apply on the next login (AC-06).
async function authenticate(req, _res, next) {
  try {
    const token = readToken(req);
    if (!token) {
      await denied(req, 401, 'missing token');
      return next(AppError.unauthorized());
    }
    let payload;
    try {
      payload = jwt.verify(token, config.jwtSecret);
    } catch {
      await denied(req, 401, 'invalid or expired token');
      return next(new AppError(401, 'Your session has expired. Please log in again.', 'SESSION_EXPIRED'));
    }
    const user = await User.findById(payload.sub).lean();
    if (!user) return next(AppError.unauthorized());
    if (user.status === ACCOUNT_STATUS.SUSPENDED) {
      return next(AppError.forbidden(SUSPENDED_MESSAGE, 'ACCOUNT_SUSPENDED'));
    }
    if (user.status !== ACCOUNT_STATUS.ACTIVE) return next(AppError.unauthorized());
    req.user = {
      id: user._id.toString(),
      _id: user._id,
      name: user.name,
      email: user.email,
      role: payload.role,
      organization: user.organization,
    };
    req.session = { issuedAt: payload.iat, expiresAt: payload.exp };
    return next();
  } catch (err) {
    return next(err);
  }
}

// Allows only the listed roles. Every refusal is written to the audit log.
function authorize(...roles) {
  const allowed = roles.flat();
  return async (req, _res, next) => {
    if (!req.user) return next(AppError.unauthorized());
    if (!allowed.includes(req.user.role)) {
      await denied(req, 403, `role ${req.user.role} not in [${allowed.join(', ')}]`);
      return next(AppError.forbidden());
    }
    return next();
  };
}

module.exports = { authenticate, authorize, readToken, SESSION_COOKIE, SUSPENDED_MESSAGE };
