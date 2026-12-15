// Login, OTP session and role-based access (AC-02, AC-04, UX-04, NFR-03).
// Covers the rules of the Sprint 1 login decision table.
const request = require('supertest');
const { createApp } = require('../src/app');
const AuditLog = require('../src/models/AuditLog');
const { outbox } = require('../src/services/mailer');
const { createUser, authHeader, PASSWORD } = require('./helpers');

const app = createApp();

function lastCode() {
  return outbox.at(-1).text.match(/\b(\d{6})\b/)[1];
}

describe('login decision table', () => {
  it('rule 1: unknown email gets the generic error and is logged', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'nobody@test.example', password: PASSWORD });
    expect(res.status).toBe(401);
    expect(res.body.error.message).toBe('Incorrect email or password');
    expect(await AuditLog.countDocuments({ action: 'login.failed' })).toBe(1);
  });

  it('rule 2: wrong password gets the same generic error', async () => {
    const user = await createUser('volunteer');
    const res = await request(app).post('/api/auth/login').send({ email: user.email, password: 'Wrong!Pass1' });
    expect(res.status).toBe(401);
    expect(res.body.error.message).toBe('Incorrect email or password');
  });

  it('rule 3: unverified account cannot log in', async () => {
    const user = await createUser('volunteer', { status: 'pending_verification', emailVerifiedAt: null });
    const res = await request(app).post('/api/auth/login').send({ email: user.email, password: PASSWORD });
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('EMAIL_NOT_VERIFIED');
  });

  it('rule 4: suspended account sees a clear message', async () => {
    const user = await createUser('volunteer', { status: 'suspended' });
    const res = await request(app).post('/api/auth/login').send({ email: user.email, password: PASSWORD });
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('ACCOUNT_SUSPENDED');
    expect(res.body.error.message).toMatch(/suspended/);
  });

  it('rule 5: correct password and code start a session with the role', async () => {
    const user = await createUser('warehouse_manager');
    const agent = request.agent(app);
    const login = await agent.post('/api/auth/login').send({ email: user.email, password: PASSWORD });
    expect(login.status).toBe(200);
    expect(login.body.mfaRequired).toBe(true);

    const verify = await agent.post('/api/auth/otp/verify').send({ challengeId: login.body.challengeId, code: lastCode() });
    expect(verify.status).toBe(200);
    expect(verify.body.user.role).toBe('warehouse_manager');
    expect(verify.headers['set-cookie'][0]).toMatch(/rg_session=.*HttpOnly.*SameSite=Strict/i);

    const me = await agent.get('/api/auth/me');
    expect(me.status).toBe(200);
    expect(me.body.user.email).toBe(user.email);

    await agent.post('/api/auth/logout').expect(200);
    await agent.get('/api/auth/me').expect(401);
  });

  it('rule 6: wrong code three times locks the session', async () => {
    const user = await createUser('volunteer');
    const login = await request(app).post('/api/auth/login').send({ email: user.email, password: PASSWORD });
    const { challengeId } = login.body;
    await request(app).post('/api/auth/otp/verify').send({ challengeId, code: '111111' }).expect(400);
    await request(app).post('/api/auth/otp/verify').send({ challengeId, code: '111112' }).expect(400);
    const locked = await request(app).post('/api/auth/otp/verify').send({ challengeId, code: '111113' });
    expect(locked.status).toBe(423);
    expect(locked.body.error.code).toBe('OTP_LOCKED');
  });
});

describe('role-based authorization (UX-04)', () => {
  it('refuses a role outside the allowed list with 403 and logs it', async () => {
    const volunteer = await createUser('volunteer');
    const res = await request(app).get('/api/audit-logs').set(authHeader(volunteer));
    expect(res.status).toBe(403);
    expect(await AuditLog.countDocuments({ action: 'access.denied' })).toBe(1);
  });

  it('cuts off a suspended user on the next request', async () => {
    const admin = await createUser('system_admin');
    const header = authHeader(admin);
    await request(app).get('/api/audit-logs').set(header).expect(200);
    admin.status = 'suspended';
    await admin.save();
    const res = await request(app).get('/api/audit-logs').set(header);
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('ACCOUNT_SUSPENDED');
  });

  it('rejects an expired or forged token', async () => {
    const res = await request(app).get('/api/auth/me').set({ Authorization: 'Bearer not.a.token' });
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('SESSION_EXPIRED');
  });
});

describe('error handling (NFR-03)', () => {
  it('answers malformed JSON with a clear message', async () => {
    const res = await request(app).post('/api/auth/login').set('Content-Type', 'application/json').send('{bad json');
    expect(res.status).toBe(400);
    expect(res.body.error.message).toMatch(/not valid JSON/);
  });
});
