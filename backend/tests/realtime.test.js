// Real-time gateway (S2-12): who may connect and which messages they receive.
const http = require('http');
const WebSocket = require('ws');
const realtime = require('../src/services/realtime');
const session = require('../src/services/session.service');
const { createUser } = require('./helpers');

let server;
let detach;
const open = [];

beforeAll(async () => {
  server = http.createServer();
  detach = realtime.attach(server);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
});

afterAll(async () => {
  detach();
  await new Promise((resolve) => server.close(resolve));
});

function connect(user, headers = {}) {
  return new Promise((resolve) => {
    const cookie = user ? { Cookie: `rg_session=${session.sign(user)}` } : {};
    const ws = new WebSocket(`ws://127.0.0.1:${server.address().port}/api/realtime`, { headers: { ...cookie, ...headers } });
    const messages = [];
    ws.on('message', (d) => {
      messages.push(JSON.parse(d));
      if (messages.length === 1) resolve({ ws, messages });
    });
    ws.on('unexpected-response', (_req, res) => resolve({ status: res.statusCode }));
    ws.on('error', () => {});
    open.push(ws);
  });
}

afterEach(() => open.splice(0).forEach((ws) => ws.terminate()));

test('refuses visitors, suspended users and other websites', async () => {
  expect(await connect(null)).toEqual({ status: 401 });
  expect(await connect(await createUser('ngo_admin', { status: 'suspended' }))).toEqual({ status: 401 });
  expect(await connect(await createUser('ngo_admin'), { Origin: 'https://evil.example' })).toEqual({ status: 401 });
});

test('delivers each message only to the roles or the user it is for', async () => {
  const admin = await createUser('ngo_admin');
  const [a, v] = await Promise.all([connect(admin), connect(await createUser('volunteer'))]);
  await realtime.publish('requests', 'created');
  await realtime.publish('notifications', 'created', { data: { title: 'Hi' }, userId: admin._id });
  await new Promise((r) => setTimeout(r, 150));
  expect(a.messages.map((m) => m.channel)).toEqual(['system', 'requests', 'notifications']);
  expect(v.messages.map((m) => m.channel)).toEqual(['system']);
});
