const jwt = require('jsonwebtoken');
const config = require('../src/config/env');
const User = require('../src/models/User');
const { hashPassword } = require('../src/utils/password');
const { ACCOUNT_STATUS } = require('../src/config/roles');

const PASSWORD = 'Str0ng!Pass';
let counter = 0;

async function createUser(role, overrides = {}) {
  counter += 1;
  return User.create({
    name: `Test ${role} ${counter}`,
    email: `${role}.${counter}@test.example`,
    role,
    organization: 'Test NGO',
    status: ACCOUNT_STATUS.ACTIVE,
    emailVerifiedAt: new Date(),
    passwordHash: await hashPassword(overrides.password || PASSWORD),
    ...overrides,
  });
}

// Bearer header for a user, as if they had completed login and OTP.
function authHeader(user, role = user.role) {
  const token = jwt.sign({ sub: user._id.toString(), role, email: user.email, name: user.name }, config.jwtSecret, {
    expiresIn: '30m',
  });
  return { Authorization: `Bearer ${token}` };
}

module.exports = { createUser, authHeader, PASSWORD };
