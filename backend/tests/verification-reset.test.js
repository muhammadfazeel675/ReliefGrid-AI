// Email verification and password reset (AC-03, AC-07).
const request = require('supertest');
const { createApp } = require('../src/app');
const User = require('../src/models/User');
const VerificationToken = require('../src/models/VerificationToken');
const PasswordResetToken = require('../src/models/PasswordResetToken');
const { outbox } = require('../src/services/mailer');
const { renderTemplate } = require('../src/services/emailTemplates');
const { comparePassword } = require('../src/utils/password');
const { createUser, authHeader, PASSWORD } = require('./helpers');

const app = createApp();

function linkToken() {
  return outbox.at(-1).text.match(/token=([a-f0-9]{64})/)[1];
}

describe('email templates', () => {
  it('escape user data in HTML', () => {
    const { html, text } = renderTemplate('verifyEmail', { name: '<script>x</script>', link: 'http://x/verify?token=a' });
    expect(html).not.toContain('<script>x');
    expect(html).toContain('&lt;script&gt;');
    expect(text).toContain('http://x/verify?token=a');
  });
});

describe('email verification (AC-03)', () => {
  async function createAccount() {
    const admin = await createUser('system_admin');
    const res = await request(app)
      .post('/api/users')
      .set(authHeader(admin))
      .send({ name: 'Sara Ahmed', email: 'sara@test.example', role: 'field_coordinator', organization: 'Relief NGO' })
      .expect(201);
    return res.body.user;
  }

  it('emails a link on account creation that activates the account', async () => {
    await createAccount();
    expect(outbox.at(-1).to).toBe('sara@test.example');
    const token = linkToken();

    const check = await request(app).get(`/api/verification/${token}`);
    expect(check.body).toMatchObject({ valid: true, email: 'sara@test.example' });

    await request(app).post('/api/verification/activate').send({ token, password: PASSWORD }).expect(200);
    const user = await User.findOne({ email: 'sara@test.example' });
    expect(user.status).toBe('active');
    expect(user.emailVerifiedAt).toBeTruthy();

    // Single use
    const again = await request(app).post('/api/verification/activate').send({ token, password: PASSWORD });
    expect(again.body.error.code).toBe('TOKEN_INVALID');
  });

  it('expires links after 24 hours', async () => {
    await createAccount();
    const token = linkToken();
    await VerificationToken.updateMany({}, { expiresAt: new Date(Date.now() - 1000) });
    const res = await request(app).get(`/api/verification/${token}`);
    expect(res.body.error.code).toBe('TOKEN_EXPIRED');
  });

  it('resends a new link and retires the old one', async () => {
    await createAccount();
    const oldToken = linkToken();
    await request(app).post('/api/verification/resend').send({ email: 'sara@test.example' }).expect(200);
    const newToken = linkToken();
    expect(newToken).not.toBe(oldToken);
    expect((await request(app).get(`/api/verification/${oldToken}`)).status).toBe(400);
    expect((await request(app).get(`/api/verification/${newToken}`)).status).toBe(200);
  });

  it('enforces password complexity on activation', async () => {
    await createAccount();
    const res = await request(app).post('/api/verification/activate').send({ token: linkToken(), password: 'simple' });
    expect(res.status).toBe(400);
    expect(res.body.error.details.password).toMatch(/uppercase/);
  });
});

describe('password reset (AC-07)', () => {
  it('resets once with a new password and refuses reuse', async () => {
    const user = await createUser('donor');
    await request(app).post('/api/password-reset/request').send({ email: user.email }).expect(200);
    const token = linkToken();

    const reuse = await request(app).post('/api/password-reset/confirm').send({ token, password: PASSWORD });
    expect(reuse.status).toBe(400);
    expect(reuse.body.error.message).toMatch(/reuse/);

    await request(app).post('/api/password-reset/confirm').send({ token, password: 'N3w!Password' }).expect(200);
    const second = await request(app).post('/api/password-reset/confirm').send({ token, password: 'An0ther!Pass' });
    expect(second.body.error.code).toBe('TOKEN_INVALID');

    const updated = await User.findById(user._id).select('+passwordHash +passwordHistory');
    expect(await comparePassword('N3w!Password', updated.passwordHash)).toBe(true);
    expect(updated.passwordHistory).toHaveLength(1);
  });

  it('gives the same answer for unknown emails', async () => {
    const res = await request(app).post('/api/password-reset/request').send({ email: 'ghost@test.example' });
    expect(res.status).toBe(200);
    expect(outbox).toHaveLength(0);
  });

  it('expires reset links after 24 hours', async () => {
    const user = await createUser('donor');
    await request(app).post('/api/password-reset/request').send({ email: user.email });
    const token = linkToken();
    await PasswordResetToken.updateMany({}, { expiresAt: new Date(Date.now() - 1000) });
    const res = await request(app).post('/api/password-reset/confirm').send({ token, password: 'N3w!Password' });
    expect(res.body.error.code).toBe('TOKEN_EXPIRED');
  });
});
