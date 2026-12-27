// Integration tests for volunteers (VS-01, VS-03, VS-07; S2-47).
const request = require('supertest');
const { createApp } = require('../src/app');
const AuditLog = require('../src/models/AuditLog');
const User = require('../src/models/User');
const Volunteer = require('../src/models/Volunteer');
const { outbox } = require('../src/services/mailer');
const { createUser, authHeader } = require('./helpers');

const app = createApp();
const hamza = {
  name: 'Hamza Khan',
  email: 'hamza.khan@testngo.org',
  phone: '+92 300 0000000',
  organization: 'Test NGO',
  locationText: 'Multan',
  skills: ['First aid', 'Driving'],
};
const register = (overrides = {}) => request(app).post('/api/volunteers').send({ ...hamza, ...overrides });
const search = async (user, query) => (await request(app).get('/api/volunteers').query(query).set(authHeader(user))).body.volunteers.map((v) => v.name);

async function activeVolunteer(name, skills, available, organization = 'Test NGO', locationText = 'Multan') {
  const user = await createUser('volunteer', { name, organization });
  await Volunteer.create({ user: user._id, skills, available, locationText });
  return user;
}

describe('registration (VS-01)', () => {
  test('creates a pending account and an unavailable profile, and emails the verification link', async () => {
    const admin = await createUser('ngo_admin');
    expect((await register()).status).toBe(201);
    const user = await User.findOne({ email: hamza.email });
    expect(user).toMatchObject({ role: 'volunteer', status: 'pending_verification' });
    expect(await Volunteer.findOne({ user: user._id }).lean()).toMatchObject({ available: false, skills: ['First aid', 'Driving'] });
    expect(outbox[0].to).toBe(hamza.email);
    expect(await search(admin, {})).toEqual([]);

    const token = outbox[0].text.match(/token=([a-f0-9]{64})/)[1];
    await request(app).post('/api/verification/activate').send({ token, password: 'Str0ng!Pass' });
    expect(await search(admin, {})).toEqual(['Hamza Khan']);
  });

  test('refuses a used email, no skills and skills that are not offered', async () => {
    await register();
    const again = await register({ email: 'HAMZA.khan@testngo.org' });
    expect(again.status).toBe(409);
    expect(again.body.error.message).toBe('Email already registered');
    expect((await register({ email: 'b@testngo.org', skills: [] })).body.error.details.skills).toBe('Select at least one skill');
    expect((await register({ email: 'b@testngo.org', skills: ['Juggling'] })).status).toBe(400);
    expect(await User.countDocuments({ role: 'volunteer' })).toBe(1);
  });

  test('the role cannot be chosen by the visitor', async () => {
    await register({ role: 'system_admin', status: 'active' });
    expect(await User.findOne({ email: hamza.email }).lean()).toMatchObject({ role: 'volunteer', status: 'pending_verification' });
  });

  test('only a system administrator changes the skills list', async () => {
    const root = await createUser('system_admin');
    const ngo = await createUser('ngo_admin');
    expect((await request(app).post('/api/volunteers/skills').set(authHeader(ngo)).send({ name: 'Boat handling' })).status).toBe(403);
    const { skill } = (await request(app).post('/api/volunteers/skills').set(authHeader(root)).send({ name: 'Boat handling' })).body;
    expect((await request(app).post('/api/volunteers/skills').set(authHeader(root)).send({ name: 'boat handling' })).status).toBe(409);
    const names = async () => (await request(app).get('/api/volunteers/skills')).body.skills.map((s) => s.name);
    expect(await names()).toEqual(expect.arrayContaining(['Boat handling', 'First aid']));
    await request(app).patch(`/api/volunteers/skills/${skill.id}`).set(authHeader(root)).send({ active: false });
    expect(await names()).not.toContain('Boat handling');
  });
});

describe('availability and search (VS-03, VS-07)', () => {
  test('the toggle takes effect at once and is logged', async () => {
    const admin = await createUser('ngo_admin');
    const user = await activeVolunteer('Hamza Khan', ['Driving'], false);
    const set = (available) => request(app).patch('/api/volunteers/me/availability').set(authHeader(user)).send({ available });
    expect((await set(true)).body.volunteer.available).toBe(true);
    expect(await search(admin, { available: true })).toEqual(['Hamza Khan']);
    const off = await set(false);
    expect(off.body.volunteer.availabilityHistory.map((h) => h.available)).toEqual([false, true]);
    expect(await search(admin, { available: true })).toEqual([]);
    expect(await AuditLog.countDocuments({ action: 'volunteer.availability_changed' })).toBe(2);
  });

  test('filters combine', async () => {
    const coordinator = await createUser('field_coordinator');
    await activeVolunteer('Ayesha', ['First aid', 'Driving'], true);
    await activeVolunteer('Bilal', ['First aid'], false, 'Relief Org');
    await activeVolunteer('Danish', ['Cooking'], true, 'Test NGO', 'Lahore');
    expect(await search(coordinator, { skills: 'First aid' })).toEqual(['Ayesha', 'Bilal']);
    expect(await search(coordinator, { skills: 'First aid,Driving' })).toEqual(['Ayesha']);
    expect(await search(coordinator, { skills: 'First aid', available: true })).toEqual(['Ayesha']);
    expect(await search(coordinator, { organization: 'test ngo' })).toEqual(['Ayesha', 'Danish']);
    expect(await search(coordinator, { location: 'lahore' })).toEqual(['Danish']);
    expect(await search(coordinator, { q: 'relief' })).toEqual(['Bilal']);
  });

  test('volunteers cannot open the directory', async () => {
    expect((await request(app).get('/api/volunteers').set(authHeader(await createUser('volunteer')))).status).toBe(403);
  });
});
