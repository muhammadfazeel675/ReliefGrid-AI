// Creates the first System Administrator (S1-4), who can then create every other account.
// Usage: set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD in backend/.env, then `npm run seed:admin`.
const config = require('../src/config/env');
const { connectDB, disconnectDB } = require('../src/config/db');
const User = require('../src/models/User');
const audit = require('../src/services/audit.service');
const { hashPassword } = require('../src/utils/password');
const { passwordProblems } = require('../src/middleware/validate');
const { ROLES, ACCOUNT_STATUS } = require('../src/config/roles');

async function seedAdmin({
  name = process.env.SEED_ADMIN_NAME || 'System Administrator',
  email = process.env.SEED_ADMIN_EMAIL,
  password = process.env.SEED_ADMIN_PASSWORD,
  organization = process.env.SEED_ADMIN_ORG || 'ReliefGrid',
} = {}) {
  if (!email || !password) throw new Error('Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD first');
  const problems = passwordProblems(password);
  if (problems.length) throw new Error(`SEED_ADMIN_PASSWORD must contain ${problems.join(', ')}`);

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) return { user: existing, created: false };

  const user = await User.create({
    name,
    email,
    organization,
    role: ROLES.SYSTEM_ADMIN,
    status: ACCOUNT_STATUS.ACTIVE,
    emailVerifiedAt: new Date(),
    passwordHash: await hashPassword(password),
  });
  await audit.record({ action: 'account.seeded', module: 'accounts', recordId: user._id, details: { email: user.email } });
  return { user, created: true };
}

if (require.main === module) {
  (async () => {
    await connectDB(config.mongoUri);
    const { user, created } = await seedAdmin();
    console.log(created ? `Created System Administrator ${user.email}` : `${user.email} already exists, nothing to do`);
    await disconnectDB();
  })().catch(async (err) => {
    console.error(err.message);
    await disconnectDB().catch(() => {});
    process.exit(1);
  });
}

module.exports = { seedAdmin };
