// JWT session handling (AC-02, S1-13). The token is kept in an httpOnly, SameSite=Strict cookie
// so page scripts cannot read it, and it lasts SESSION_MINUTES (30) from the last activity:
// the portal refreshes it while the user is active (AC-05).
const jwt = require('jsonwebtoken');
const config = require('../config/env');
const { SESSION_COOKIE } = require('../middleware/auth');

function sign(user) {
  return jwt.sign(
    { sub: user._id.toString(), role: user.role, email: user.email, name: user.name },
    config.jwtSecret,
    { expiresIn: `${config.sessionMinutes}m` }
  );
}

function cookieOptions() {
  return {
    httpOnly: true,
    secure: config.isProduction,
    sameSite: 'strict',
    path: '/',
    maxAge: config.sessionMinutes * 60 * 1000,
  };
}

function start(res, user) {
  const token = sign(user);
  res.cookie(SESSION_COOKIE, token, cookieOptions());
  return { token, expiresAt: new Date(Date.now() + config.sessionMinutes * 60 * 1000) };
}

function end(res) {
  const opts = cookieOptions();
  delete opts.maxAge;
  res.clearCookie(SESSION_COOKIE, opts);
}

module.exports = { sign, start, end };
