// Foundation tests (S1-12): health check, validation, account creation, audit log and OTP.
const request = require('supertest');
const { createApp } = require('../src/app');
const AuditLog = require('../src/models/AuditLog');
const otp = require('../src/services/otp.service');
const OtpCode = require('../src/models/OtpCode');
const audit = require('../src/services/audit.service');
const { outbox } = require('../src/services/mailer');
const { stripOperators, passwordProblems } = require('../src/middleware/validate');
const { seedAdmin } = require('../scripts/seed-admin');
const { createUser, authHeader } = require('./helpers');

const app = createApp();

describe('health check (NFR-07)', () => {
  it('reports the API and database as up', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ status: 'ok', db: 'up' });
    expect(res.headers['server-timing']).toMatch(/app;dur=/);
  });

  it('returns JSON 404 for unknown endpoints', async () => {
    const res = await request(app).get('/api/nope');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });
});

describe('validation and sanitization (NFR-06)', () => {
  it('strips NoSQL operator keys', () => {
    expect(stripOperators({ email: { $ne: null }, name: 'a', nested: { 'a.b': 1, ok: 2 } })).toEqual({
      email: {},
      name: 'a',
      nested: { ok: 2 },
    });
  });

  it('checks password complexity', () => {
    expect(passwordProblems('weak')).toHaveLength(4);
    expect(passwordProblems('Str0ng!Pass')).toHaveLength(0);
  });

  it('rejects unauthenticated requests with 401', async () => {
    const res = await request(app).post('/api/users').send({ name: 'x' });
    expect(res.status).toBe(401);
  });
});

describe('account creation (AC-01)', () => {
  it('seeds the first System Administrator once', async () => {
    const first = await seedAdmin({ email: 'root@test.example', password: 'Str0ng!Pass' });
    const second = await seedAdmin({ email: 'root@test.example', password: 'Str0ng!Pass' });
    expect(first.created).toBe(true);
    expect(second.created).toBe(false);
    expect(first.user.role).toBe('system_admin');
  });

  it('lets a System Administrator create an account with a role', async () => {
    const admin = await createUser('system_admin');
    const res = await request(app)
      .post('/api/users')
      .set(authHeader(admin))
      .send({ name: 'Ayesha Khan', email: 'Ayesha@Test.example', role: 'warehouse_manager', organization: 'Relief NGO' });
    expect(res.status).toBe(201);
    expect(res.body.user).toMatchObject({ email: 'ayesha@test.example', role: 'warehouse_manager', status: 'pending_verification' });
    const log = await AuditLog.findOne({ action: 'account.created' });
    expect(log.recordId).toBe(res.body.user.id);
  });

  it('rejects duplicate emails', async () => {
    const admin = await createUser('system_admin');
    const body = { name: 'Bilal', email: 'bilal@test.example', role: 'volunteer', organization: 'Relief NGO' };
    await request(app).post('/api/users').set(authHeader(admin)).send(body).expect(201);
    const res = await request(app).post('/api/users').set(authHeader(admin)).send(body);
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('DUPLICATE_EMAIL');
  });

  it('returns field errors for invalid input', async () => {
    const admin = await createUser('system_admin');
    const res = await request(app).post('/api/users').set(authHeader(admin)).send({ name: '<b>', email: 'bad', role: 'king' });
    expect(res.status).toBe(400);
    expect(Object.keys(res.body.error.details)).toEqual(expect.arrayContaining(['name', 'email', 'role', 'organization']));
  });

  it('refuses other roles', async () => {
    const ngo = await createUser('ngo_admin');
    const res = await request(app)
      .post('/api/users')
      .set(authHeader(ngo))
      .send({ name: 'Bilal', email: 'b2@test.example', role: 'volunteer', organization: 'Relief NGO' });
    expect(res.status).toBe(403);
  });
});

describe('audit log (AC-09)', () => {
  it('cannot be edited or deleted', async () => {
    const entry = await audit.record({ action: 'test.action', module: 'test' });
    await expect(AuditLog.updateOne({ _id: entry._id }, { action: 'changed' })).rejects.toThrow(/immutable/);
    await expect(AuditLog.deleteOne({ _id: entry._id })).rejects.toThrow(/immutable/);
    entry.action = 'changed';
    await expect(entry.save()).rejects.toThrow(/immutable/);
  });

  it('filters entries and exports CSV for the System Administrator', async () => {
    const admin = await createUser('system_admin');
    await audit.record({ action: 'a.one', module: 'm1', actor: admin });
    await audit.record({ action: '=cmd', module: 'm2', actor: admin });
    const res = await request(app).get('/api/audit-logs?module=m1').set(authHeader(admin));
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(1);
    expect(res.body.items[0].action).toBe('a.one');

    const csv = await request(app).get('/api/audit-logs/export').set(authHeader(admin));
    expect(csv.headers['content-type']).toMatch(/text\/csv/);
    expect(csv.text).toContain('Timestamp,User,Role,Module,Action');
    expect(csv.text).toContain("'=cmd");
  });
});

describe('email OTP (AC-04)', () => {
  it('sends a six-digit code and accepts it once', async () => {
    const user = await createUser('volunteer');
    const { challengeId } = await otp.issue(user);
    const code = outbox.at(-1).text.match(/\b(\d{6})\b/)[1];
    const verified = await otp.verify(challengeId, code);
    expect(verified._id.toString()).toBe(user._id.toString());
    await expect(otp.verify(challengeId, code)).rejects.toMatchObject({ code: 'OTP_INVALID_SESSION' });
  });

  it('locks after three wrong codes', async () => {
    const user = await createUser('volunteer');
    const { challengeId } = await otp.issue(user);
    await expect(otp.verify(challengeId, '000000')).rejects.toMatchObject({ code: 'OTP_INCORRECT' });
    await expect(otp.verify(challengeId, '000001')).rejects.toMatchObject({ code: 'OTP_INCORRECT' });
    await expect(otp.verify(challengeId, '000002')).rejects.toMatchObject({ code: 'OTP_LOCKED' });
    const code = outbox.at(-1).text.match(/\b(\d{6})\b/)[1];
    await expect(otp.verify(challengeId, code)).rejects.toMatchObject({ code: 'OTP_LOCKED' });
  });

  it('expires after ten minutes', async () => {
    const user = await createUser('volunteer');
    const { challengeId } = await otp.issue(user);
    await OtpCode.collection.updateOne({ challengeId }, { $set: { expiresAt: new Date(Date.now() - 1000) } });
    const code = outbox.at(-1).text.match(/\b(\d{6})\b/)[1];
    await expect(otp.verify(challengeId, code)).rejects.toMatchObject({ code: 'OTP_EXPIRED' });
  });
});
