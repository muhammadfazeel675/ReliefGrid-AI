// Integration tests for incidents: creation, score, status, search, assignment, notes and
// timeline (IM-01 to IM-05, IM-07 to IM-09; S2-14, S2-37, S2-47).
const request = require('supertest');
const { createApp } = require('../src/app');
const AuditLog = require('../src/models/AuditLog');
const Incident = require('../src/models/Incident');
const IncidentNote = require('../src/models/IncidentNote');
const Notification = require('../src/models/Notification');
const { outbox } = require('../src/services/mailer');
const { scoreSeverity } = require('../src/services/severity');
const { createUser, authHeader } = require('./helpers');

const app = createApp();

const flood = {
  type: 'flood',
  locationText: 'Muzaffargarh',
  lat: 30.07,
  lng: 71.19,
  description: 'River overflow, 300 households affected',
  severity: 'high',
  affectedPopulation: 1500,
  injuriesReported: true,
  remoteness: 'rural',
};

async function createIncident(admin, overrides = {}) {
  const res = await request(app).post('/api/incidents').set(authHeader(admin)).send({ ...flood, ...overrides });
  expect(res.status).toBe(201);
  return res.body.incident;
}

const patchStatus = (user, id, status) => request(app).patch(`/api/incidents/${id}/status`).set(authHeader(user)).send({ status });

describe('creating incidents (IM-01)', () => {
  test('saves the incident as Reported with a unique id and an audit entry', async () => {
    const admin = await createUser('ngo_admin');
    const first = await createIncident(admin);
    const second = await createIncident(admin);
    expect(first).toMatchObject({ status: 'reported', type: 'flood', lat: 30.07, lng: 71.19, severity: 'high' });
    expect(first.incidentId).toMatch(/^INC-\d{4}-00001$/);
    expect(second.incidentId).not.toBe(first.incidentId);
    expect(await AuditLog.countDocuments({ action: 'incident.created', recordId: first.id })).toBe(1);
  });

  test('names every missing field and saves nothing', async () => {
    const admin = await createUser('ngo_admin');
    const res = await request(app).post('/api/incidents').set(authHeader(admin)).send({});
    expect(res.status).toBe(400);
    expect(res.body.error.details.type).toBe('Incident type is required');
    expect(Object.keys(res.body.error.details).sort()).toEqual(['affectedPopulation', 'lat', 'lng', 'locationText', 'remoteness', 'severity', 'type']);
    expect(await Incident.countDocuments()).toBe(0);
  });

  test('is refused for other roles', async () => {
    for (const role of ['field_coordinator', 'warehouse_manager', 'volunteer', 'donor']) {
      const user = await createUser(role);
      expect((await request(app).post('/api/incidents').set(authHeader(user)).send(flood)).status).toBe(403);
    }
  });
});

describe('severity score (IM-02)', () => {
  test('large population with injuries is High, small without injuries is Low', () => {
    const high = scoreSeverity({ type: 'flood', affectedPopulation: 1500, injuriesReported: true, remoteness: 'rural' });
    expect(high).toMatchObject({ level: 'high', value: 75 });
    expect(high.factors.reduce((s, f) => s + f.points, 0)).toBe(high.value);
    expect(scoreSeverity({ type: 'flood', affectedPopulation: 40, injuriesReported: false, remoteness: 'remote' }).level).toBe('low');
    expect(scoreSeverity({ type: 'earthquake', affectedPopulation: 9000, injuriesReported: true, remoteness: 'remote' })).toMatchObject({ level: 'critical', value: 100 });
  });

  test('can be changed with a reason, which is logged', async () => {
    const admin = await createUser('ngo_admin');
    const { incidentId, id } = await createIncident(admin);
    const url = `/api/incidents/${incidentId}/severity`;
    expect((await request(app).patch(url).set(authHeader(admin)).send({ level: 'medium' })).status).toBe(400);
    const res = await request(app).patch(url).set(authHeader(admin)).send({ level: 'medium', reason: 'Access road blocked' });
    expect(res.body.incident.score).toMatchObject({ level: 'medium', computedLevel: 'high', override: { reason: 'Access road blocked' } });
    const entry = await AuditLog.findOne({ action: 'incident.severity_changed', recordId: id }).lean();
    expect(entry.details).toMatchObject({ from: 'high', to: 'medium', reason: 'Access road blocked' });
  });
});

describe('status lifecycle (IM-03)', () => {
  test('moves one step at a time and never back', async () => {
    const admin = await createUser('ngo_admin');
    const { incidentId, id } = await createIncident(admin);
    expect((await patchStatus(admin, incidentId, 'contained')).status).toBe(409);
    expect((await patchStatus(admin, incidentId, 'active')).body.incident.status).toBe('active');
    const back = await patchStatus(admin, incidentId, 'reported');
    expect(back.status).toBe(409);
    expect(back.body.error.code).toBe('INVALID_TRANSITION');
    await patchStatus(admin, incidentId, 'contained');
    expect((await patchStatus(admin, incidentId, 'resolved')).body.incident).toMatchObject({ status: 'resolved', nextStatus: null });
    expect((await patchStatus(admin, incidentId, 'active')).status).toBe(409);
    expect(await AuditLog.countDocuments({ action: 'incident.status_changed', recordId: id })).toBe(3);
  });

  test('coordinators cannot change it', async () => {
    const admin = await createUser('ngo_admin');
    const coordinator = await createUser('field_coordinator');
    const { incidentId } = await createIncident(admin);
    expect((await patchStatus(coordinator, incidentId, 'active')).status).toBe(403);
  });
});

describe('search and filters (IM-08)', () => {
  const list = async (user, query) => (await request(app).get('/api/incidents').query(query).set(authHeader(user))).body;

  test('filters combine, and resolved incidents are archived but searchable', async () => {
    const admin = await createUser('ngo_admin');
    const a = await createIncident(admin);
    await createIncident(admin, { type: 'fire', locationText: 'Lahore', severity: 'low' });
    const c = await createIncident(admin, { locationText: 'Sukkur', severity: 'critical' });
    await Incident.collection.updateOne({ incidentId: c.incidentId }, { $set: { createdAt: new Date('2026-11-10') } });

    expect((await list(admin, {})).total).toBe(3);
    expect((await list(admin, { type: 'flood' })).total).toBe(2);
    expect((await list(admin, { type: 'flood', from: '2026-11-01', to: '2026-11-30' })).incidents.map((i) => i.incidentId)).toEqual([c.incidentId]);
    expect((await list(admin, { q: 'muzaffar' })).incidents.map((i) => i.incidentId)).toEqual([a.incidentId]);
    expect((await list(admin, { q: a.incidentId })).total).toBe(1);
    expect((await list(admin, { q: '.*' })).total).toBe(0);

    for (const s of ['active', 'contained', 'resolved']) await patchStatus(admin, a.incidentId, s);
    expect((await list(admin, {})).total).toBe(2);
    expect((await list(admin, { status: 'resolved' })).total).toBe(1);
    expect((await list(admin, { q: 'Muzaffargarh' })).total).toBe(1);
    expect((await list(admin, { archived: true })).total).toBe(3);
  });
});

describe('assignments (IM-09)', () => {
  test('several staff can be assigned; they are notified, see the incident, and can be removed', async () => {
    const admin = await createUser('ngo_admin');
    const [ali, sana] = [await createUser('field_coordinator'), await createUser('field_coordinator')];
    const bilal = await createUser('warehouse_manager');
    const { incidentId, id } = await createIncident(admin);
    const url = `/api/incidents/${incidentId}`;
    expect((await request(app).get(url).set(authHeader(ali))).status).toBe(404);

    const res = await request(app).post(`${url}/assignments`).set(authHeader(admin)).send({ userIds: [ali.id, sana.id, bilal.id] });
    expect(res.body.incident.assignments).toHaveLength(3);
    expect(res.body.incident.assignments[0]).toMatchObject({ assignedByName: admin.name });
    expect((await request(app).get(url).set(authHeader(ali))).status).toBe(200);
    expect((await request(app).get('/api/incidents').set(authHeader(sana))).body.total).toBe(1);
    expect(await Notification.countDocuments({ user: ali._id })).toBe(1);
    expect(outbox.map((m) => m.to).sort()).toEqual([ali.email, sana.email, bilal.email].sort());

    expect((await request(app).post(`${url}/assignments`).set(authHeader(admin)).send({ userIds: [ali.id] })).status).toBe(409);
    const removed = await request(app).delete(`${url}/assignments/${ali.id}`).set(authHeader(admin));
    expect(removed.body.incident).toMatchObject({ status: 'reported' });
    expect(removed.body.incident.assignments).toHaveLength(2);
    expect((await request(app).get(url).set(authHeader(ali))).status).toBe(404);
    expect(await AuditLog.countDocuments({ recordId: id, action: { $in: ['incident.assigned', 'incident.unassigned'] } })).toBe(4);
  });

  test('volunteers and suspended staff cannot be assigned', async () => {
    const admin = await createUser('ngo_admin');
    const { incidentId } = await createIncident(admin);
    for (const user of [await createUser('volunteer'), await createUser('field_coordinator', { status: 'suspended' })]) {
      const res = await request(app).post(`/api/incidents/${incidentId}/assignments`).set(authHeader(admin)).send({ userIds: [user.id] });
      expect(res.status).toBe(400);
    }
  });
});

describe('notes and timeline (IM-04, IM-05)', () => {
  test('notes show author, role and time, reject empty text and are immutable', async () => {
    const admin = await createUser('ngo_admin');
    const ali = await createUser('field_coordinator', { name: 'Ali Raza' });
    const { incidentId } = await createIncident(admin);
    const url = `/api/incidents/${incidentId}/notes`;
    expect((await request(app).post(url).set(authHeader(ali)).send({ text: 'x' })).status).toBe(404);
    await request(app).post(`/api/incidents/${incidentId}/assignments`).set(authHeader(admin)).send({ userIds: [ali.id] });

    const empty = await request(app).post(url).set(authHeader(ali)).send({ text: '   ' });
    expect(empty.status).toBe(400);
    expect(empty.body.error.message).toBe('Note cannot be empty');
    await request(app).post(url).set(authHeader(ali)).send({ text: 'Two bridges washed away' });
    const { notes } = (await request(app).get(url).set(authHeader(admin))).body;
    expect(notes).toEqual([expect.objectContaining({ text: 'Two bridges washed away', authorName: 'Ali Raza', authorRole: 'Field Coordinator' })]);
    await expect(IncidentNote.updateOne({}, { text: 'changed' })).rejects.toThrow('cannot be edited');
    await expect(IncidentNote.deleteMany({})).rejects.toThrow('cannot be edited');
  });

  test('the timeline lists every action in either order and exports as CSV', async () => {
    const admin = await createUser('ngo_admin', { name: 'Amina Khan' });
    const ali = await createUser('field_coordinator', { name: 'Ali Raza' });
    const { incidentId } = await createIncident(admin);
    const url = `/api/incidents/${incidentId}`;
    await patchStatus(admin, incidentId, 'active');
    await request(app).post(`${url}/assignments`).set(authHeader(admin)).send({ userIds: [ali.id] });
    await request(app).post(`${url}/notes`).set(authHeader(ali)).send({ text: 'Water level falling' });

    const oldest = (await request(app).get(`${url}/timeline?order=oldest`).set(authHeader(admin))).body.entries;
    expect(oldest.map((e) => e.label)).toEqual(['Incident created', 'Status changed', 'Person assigned', 'Note added']);
    expect(oldest[1]).toMatchObject({ userName: 'Amina Khan', detail: 'Reported to Active' });
    const newest = (await request(app).get(`${url}/timeline`).set(authHeader(admin))).body.entries;
    expect(newest.map((e) => e.id)).toEqual(oldest.map((e) => e.id).reverse());

    const csv = await request(app).get(`${url}/timeline/export`).set(authHeader(admin));
    expect(csv.headers['content-type']).toContain('text/csv');
    expect(csv.text.split('\r\n')).toHaveLength(5);
  });
});
