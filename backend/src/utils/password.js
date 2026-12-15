const bcrypt = require('bcryptjs');
const config = require('../config/env');

// Lower cost in tests keeps the suite fast; 12 rounds elsewhere.
const ROUNDS = config.isTest ? 4 : 12;

function hashPassword(plain) {
  return bcrypt.hash(plain, ROUNDS);
}

function comparePassword(plain, hash) {
  if (!hash) return Promise.resolve(false);
  return bcrypt.compare(plain, hash);
}

module.exports = { hashPassword, comparePassword, ROUNDS };
