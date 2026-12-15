// Authentication and role check middleware.
// Foundation version: verifies the session token and checks the role. Zoha's UX-04 work
// (S1-16) extends this with audit logging of refused requests and the suspended-account message.
const jwt = require('jsonwebtoken');
const config = require('../config/env');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const { ACCOUNT_STATUS } = require('../config/roles');

const SESSION_COOKIE = 'rg_session';

function readToken(req) {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) return header.slice(7);
  return req.cookies?.[SESSION_COOKIE] || null;
}

async function authenticate(req, _res, next) {
  try {
    const token = readToken(req);
    if (!token) return next(AppError.unauthorized());
    let payload;
    try {
      payload = jwt.verify(token, config.jwtSecret);
    } catch {
      return next(AppError.unauthorized('Your session has expired. Please log in again.'));
    }
    const user = await User.findById(payload.sub).lean();
    if (!user || user.status !== ACCOUNT_STATUS.ACTIVE) return next(AppError.unauthorized());
    req.user = {
      id: user._id.toString(),
      _id: user._id,
      name: user.name,
      email: user.email,
      role: payload.role,
      organization: user.organization,
    };
    return next();
  } catch (err) {
    return next(err);
  }
}

function authorize(...roles) {
  const allowed = roles.flat();
  return (req, _res, next) => {
    if (!req.user) return next(AppError.unauthorized());
    if (!allowed.includes(req.user.role)) return next(AppError.forbidden());
    return next();
  };
}

module.exports = { authenticate, authorize, readToken, SESSION_COOKIE };
