// Account management, profile and announcements (AC-06, AC-08, RA-05, S1-39).
const request = require('supertest');
const { createApp } = require('../src/app');
const AuditLog = require('../src/models/AuditLog');
const { createUser, authHeader } = require('./helpers');

const app = createApp();

describe('suspend, reactivate and change role (AC-06)', () => {
  it('suspends and reactivates an account and logs both', async () => {
    const admin = await createUser('system_admin');
    const user = await createUser('volunteer');
    const suspend = await request(app)
      .patch(`/api/users/${user._id}/status`)
      .set(authHeader(admin))
      .send({ status: 'suspended', reason: 'Left the organization' });
    expect(suspend.status).toBe(200);
    expect(suspend.body.user.status).toBe('suspended');

    await request(app).patch(`/api/users/${user._id}/status`).set(authHeader(admin)).send({ status: 'active' }).expect(200);
    const actions = (await AuditLog.find({ module: 'accounts' }).lean()).map((l) => l.action);
    expect(actions).toEqual(expect.arrayContaining(['account.suspended', 'account.reactivated']));
  });

  it('changes a role that applies on the next login', async () => {
    const admin = await createUser('system_admin');
    const user = await createUser('volunteer');
    const oldSession = authHeader(user);
    const res = await request(app).patch(`/api/users/${user._id}/role`).set(authHeader(admin)).send({ role: 'ngo_admin' });
    expect(res.body.user.role).toBe('ngo_admin');
    const post = { title: 'Role test', body: 'Checking which role applies' };
    // The existing session keeps the old role until the user logs in again...
    await request(app).post('/api/announcements').set(oldSession).send(post).expect(403);
    // ...and a new login carries the new role.
    await request(app).post('/api/announcements').set(authHeader(user, 'ngo_admin')).send(post).expect(201);
    expect(await AuditLog.countDocuments({ action: 'account.role_changed' })).toBe(1);
  });

  it('stops admins changing their own account and other roles using the endpoint', async () => {
    const admin = await createUser('system_admin');
    await request(app).patch(`/api/users/${admin._id}/status`).set(authHeader(admin)).send({ status: 'suspended' }).expect(400);
    const ngo = await createUser('ngo_admin');
    await request(app).patch(`/api/users/${admin._id}/role`).set(authHeader(ngo)).send({ role: 'donor' }).expect(403);
  });

  it('still lets NGO admins read the account list it shares a path with', async () => {
    const ngo = await createUser('ngo_admin');
    const res = await request(app).get('/api/users').set(authHeader(ngo));
    expect(res.status).toBe(200);
    expect(res.body.users.length).toBeGreaterThan(0);
  });
});

describe('profile (AC-08)', () => {
  it('updates name, organization and phone but never email or role', async () => {
    const user = await createUser('volunteer');
    const res = await request(app)
      .patch('/api/profile')
      .set(authHeader(user))
      .send({ name: 'New Name', phone: '+92 300 1234567', email: 'hacker@test.example', role: 'system_admin' });
    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({ name: 'New Name', phone: '+92 300 1234567', email: user.email, role: 'volunteer' });
    expect(res.body.changed).toEqual(['name', 'phone']);
    expect(await AuditLog.countDocuments({ action: 'profile.updated' })).toBe(1);
  });
});

describe('announcements (RA-05)', () => {
  it('lets NGO admins post and everyone read, archiving expired ones', async () => {
    const ngo = await createUser('ngo_admin');
    const volunteer = await createUser('volunteer');
    await request(app)
      .post('/api/announcements')
      .set(authHeader(ngo))
      .send({ title: 'Warehouse B closed', body: 'Use warehouse A until Friday.', expiresAt: new Date(Date.now() + 86400000) })
      .expect(201);
    await request(app)
      .post('/api/announcements')
      .set(authHeader(volunteer))
      .send({ title: 'Not allowed', body: 'Volunteers cannot post.' })
      .expect(403);

    const list = await request(app).get('/api/announcements').set(authHeader(volunteer));
    expect(list.body.announcements).toHaveLength(1);

    const Announcement = require('../src/models/Announcement');
    await Announcement.updateMany({}, { expiresAt: new Date(Date.now() - 1000) });
    expect((await request(app).get('/api/announcements').set(authHeader(volunteer))).body.announcements).toHaveLength(0);
    expect((await request(app).get('/api/announcements?archived=true').set(authHeader(volunteer))).body.announcements).toHaveLength(1);
  });

  it('rejects an expiry date in the past', async () => {
    const ngo = await createUser('ngo_admin');
    const res = await request(app)
      .post('/api/announcements')
      .set(authHeader(ngo))
      .send({ title: 'Old news', body: 'Already expired', expiresAt: '2020-01-01' });
    expect(res.status).toBe(400);
  });
});
