// Demo data for local development only: one active account per role, all with the password in
// DEMO_PASSWORD (default shown below), plus a welcome announcement. Refuses to run in production.
const config = require('../src/config/env');
const { connectDB, disconnectDB } = require('../src/config/db');
const User = require('../src/models/User');
const { hashPassword } = require('../src/utils/password');
const { ROLES, ROLE_LABELS, ACCOUNT_STATUS } = require('../src/config/roles');
const { seedAdmin } = require('./seed-admin');

const DEMO_PASSWORD = process.env.DEMO_PASSWORD || 'Demo!Pass123';

async function seedDemo() {
  if (config.isProduction) throw new Error('seed:demo is for local development only');
  const created = [];
  const admin = await seedAdmin({
    email: process.env.SEED_ADMIN_EMAIL || 'admin@reliefgrid.example',
    password: process.env.SEED_ADMIN_PASSWORD || DEMO_PASSWORD,
  });
  created.push(admin.user.email);

  for (const role of Object.values(ROLES)) {
    if (role === ROLES.SYSTEM_ADMIN) continue;
    const email = `${role.replace('_', '.')}@reliefgrid.example`;
    if (await User.exists({ email })) continue;
    await User.create({
      name: `Demo ${ROLE_LABELS[role]}`,
      email,
      role,
      organization: 'ReliefGrid Demo NGO',
      status: ACCOUNT_STATUS.ACTIVE,
      emailVerifiedAt: new Date(),
      passwordHash: await hashPassword(DEMO_PASSWORD),
    });
    created.push(email);
  }
  return created;
}

if (require.main === module) {
  (async () => {
    await connectDB(config.mongoUri);
    const emails = await seedDemo();
    console.log('Demo accounts (password: %s, admin uses SEED_ADMIN_PASSWORD if set):\n  %s', DEMO_PASSWORD, emails.join('\n  '));
    await disconnectDB();
  })().catch(async (err) => {
    console.error(err.message);
    await disconnectDB().catch(() => {});
    process.exit(1);
  });
}

module.exports = { seedDemo, DEMO_PASSWORD };
