// Integration tests for relief requests: public form, dashboard counts, queue filters,
// verification, assignment and details (RR-01, RR-05, RR-06, RR-09, RR-10; S2-14, S2-37).
const request = require('supertest');
const { createApp } = require('../src/app');
const AuditLog = require('../src/models/AuditLog');
const ReliefRequest = require('../src/models/ReliefRequest');
const { outbox } = require('../src/services/mailer');
const { createUser, authHeader } = require('./helpers');

const app = createApp();

const form = { locationText: 'Khangarh village', lat: 30.0, lng: 71.2, householdSize: 6, needType: 'food', needDescription: 'Food and drinking water' };
const submit = (overrides = {}) => request(app).post('/api/public/requests').send({ ...form, ...overrides });
const incidentBody = { type: 'flood', locationText: 'Muzaffargarh', lat: 30.07, lng: 71.19, severity: 'high', affectedPopulation: 900, remoteness: 'rural' };

async function createIncident(admin, overrides = {}) {
  return (await request(app).post('/api/incidents').set(authHeader(admin)).send({ ...incidentBody, ...overrides })).body.incident;
}

const get = (user, url, query = {}) => request(app).get(url).query(query).set(authHeader(user));

describe('public form (RR-01)', () => {
  test('needs no login, returns a reference number and links the nearest open incident', async () => {
    const admin = await createUser('ngo_admin');
    await createIncident(admin, { locationText: 'Multan', lat: 30.2, lng: 71.45 });
    const near = await createIncident(admin);
    const res = await submit();
    expect(res.status).toBe(201);
    expect(res.body.referenceNo).toMatch(/^RG-\d{4}-00001$/);
    const { request: saved } = (await get(admin, `/api/requests/${res.body.referenceNo}`)).body;
    expect(saved).toMatchObject({ status: 'pending', submitterName: '', incident: { incidentId: near.incidentId } });
    expect(await AuditLog.countDocuments({ action: 'request.submitted' })).toBe(1);
  });

  test('matches by place name without a pin, and saves without an incident when none is near', async () => {
    const admin = await createUser('ngo_admin');
    const incident = await createIncident(admin);
    await submit({ lat: undefined, lng: undefined, locationText: 'Near the canal, muzaffargarh' });
    await submit({ lat: 24.86, lng: 67.0, locationText: 'Karachi' });
    const saved = await ReliefRequest.find().sort({ referenceNo: 1 }).populate('incident').lean();
    expect(saved[0].incident.incidentId).toBe(incident.incidentId);
    expect(saved[1].incident).toBeUndefined();
  });

  test('asks for the need description', async () => {
    const res = await submit({ needDescription: ' ' });
    expect(res.status).toBe(400);
    expect(res.body.error.details.needDescription).toBe('Need description is required');
    expect(await ReliefRequest.countDocuments()).toBe(0);
  });
});

describe('dashboard and queue (RR-05, RR-09)', () => {
  test('counts and list follow the same combined filters', async () => {
    const admin = await createUser('ngo_admin');
    const incident = await createIncident(admin);
    await submit();
    await submit({ needType: 'shelter', needDescription: 'Tent needed', submitterName: 'Zainab' });
    await submit({ needType: 'shelter', needDescription: 'Tent needed', lat: 24.86, lng: 67, locationText: 'Karachi' });

    const all = (await get(admin, '/api/requests/stats')).body;
    expect(all).toMatchObject({ total: 3, byStatus: { pending: 3, assigned: 0, escalated: 0 }, byNeedType: { shelter: 2, food: 1 } });
    const filter = { incident: incident.incidentId, needType: 'shelter' };
    expect((await get(admin, '/api/requests/stats', filter)).body).toMatchObject({ total: 1, byNeedType: { shelter: 1, food: 0 } });
    expect((await get(admin, '/api/requests', filter)).body.requests.map((r) => r.submitterName)).toEqual(['Zainab']);
    expect((await get(admin, '/api/requests', { q: 'zain' })).body.total).toBe(1);
    expect((await get(admin, '/api/requests', { q: '00003' })).body.requests[0].locationText).toBe('Karachi');
    expect((await get(admin, '/api/requests', { status: 'pending', needType: 'food' })).body.total).toBe(1);
    expect((await get(admin, '/api/requests', { to: '2020-01-01' })).body.total).toBe(0);
  });

  test('is closed to volunteers and to visitors', async () => {
    expect((await get(await createUser('volunteer'), '/api/requests')).status).toBe(403);
    expect((await request(app).get('/api/requests/stats')).status).toBe(401);
  });
});

describe('verification and assignment (RR-06, RR-10)', () => {
  test('a verified request is assigned once; the coordinator is emailed and can open it', async () => {
    const admin = await createUser('ngo_admin');
    const ali = await createUser('field_coordinator', { name: 'Ali Raza' });
    const sana = await createUser('field_coordinator', { name: 'Sana Iqbal' });
    const { referenceNo } = (await submit()).body;
    const url = `/api/requests/${referenceNo}`;
    const assign = (user) => request(app).patch(`${url}/assign`).set(authHeader(admin)).send({ coordinatorId: user.id });

    expect((await assign(ali)).body.error.code).toBe('NOT_VERIFIED');
    expect((await request(app).patch(`${url}/verify`).set(authHeader(admin))).body.request).toMatchObject({ status: 'in_review', verified: true });
    expect((await get(ali, url)).status).toBe(404);

    const done = await assign(ali);
    expect(done.body.request).toMatchObject({ status: 'assigned', assignedTo: { name: 'Ali Raza' } });
    expect(done.body.request.statusHistory.map((s) => s.status)).toEqual(['pending', 'in_review', 'assigned']);
    expect(outbox).toHaveLength(1);
    expect(outbox[0]).toMatchObject({ to: ali.email });

    const again = await assign(sana);
    expect(again.status).toBe(409);
    expect(again.body.error.message).toBe('Request is already assigned');
    expect(await AuditLog.countDocuments({ action: 'request.assigned' })).toBe(1);

    expect((await get(ali, url)).status).toBe(200);
    expect((await get(sana, url)).status).toBe(404);
    expect((await request(app).patch(`${url}/assign`).set(authHeader(ali)).send({ coordinatorId: ali.id })).status).toBe(403);
    const noted = await request(app).post(`${url}/notes`).set(authHeader(ali)).send({ text: 'Visited the family' });
    expect(noted.body.request.notes[0]).toMatchObject({ text: 'Visited the family', authorName: 'Ali Raza' });
  });

  test('coordinators are listed with workload, those nearby first', async () => {
    const admin = await createUser('ngo_admin');
    await createUser('field_coordinator', { name: 'Ahmed Far' });
    const near = await createUser('field_coordinator', { name: 'Zoya Near' });
    const incident = await createIncident(admin);
    await request(app).post(`/api/incidents/${incident.incidentId}/assignments`).set(authHeader(admin)).send({ userIds: [near.id] });
    const { referenceNo } = (await submit()).body;
    const { coordinators } = (await get(admin, `/api/requests/${referenceNo}/coordinators`)).body;
    expect(coordinators.map((c) => [c.name, c.nearby, c.openIncidents])).toEqual([['Zoya Near', true, 1], ['Ahmed Far', false, 0]]);
  });

  test('an unknown reference is reported as not found', async () => {
    const res = await get(await createUser('ngo_admin'), '/api/requests/RG-2026-99999');
    expect(res.status).toBe(404);
    expect(res.body.error.message).toBe('Request not found');
  });
});
