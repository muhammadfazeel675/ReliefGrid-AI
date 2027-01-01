// Real-time gateway (S2-12). Modules call publish(); browsers connect to /api/realtime.
// - The session cookie is checked when a browser connects, and each channel has allowed roles.
// - Messages only say what changed ("incidents", created). Pages then reload their data through
//   the API, so nothing is sent that the user could not read anyway.
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const { WebSocketServer } = require('ws');
const config = require('../config/env');
const User = require('../models/User');
const RealtimeEvent = require('../models/RealtimeEvent');
const { SESSION_COOKIE } = require('../middleware/auth');
const { ROLES, ADMIN_ROLES, ACCOUNT_STATUS } = require('../config/roles');

const PATH = '/api/realtime';
const PING_MS = 25000;
const FANOUT_MS = 2000;
const INSTANCE = crypto.randomBytes(8).toString('hex');

const CHANNEL_ROLES = {
  incidents: [...ADMIN_ROLES, ROLES.FIELD_COORDINATOR, ROLES.WAREHOUSE_MANAGER],
  requests: [...ADMIN_ROLES, ROLES.FIELD_COORDINATOR],
  volunteers: [...ADMIN_ROLES, ROLES.FIELD_COORDINATOR],
  inventory: [...ADMIN_ROLES, ROLES.WAREHOUSE_MANAGER],
  notifications: Object.values(ROLES),
};

const clients = new Set();

function deliver({ channel, event, data, userId }) {
  const text = JSON.stringify({ channel, event, data });
  for (const client of clients) {
    if (client.readyState !== 1) continue;
    if (userId ? client.userId !== String(userId) : !CHANNEL_ROLES[channel]?.includes(client.role)) continue;
    client.send(text);
  }
}

/** Sends an event to everyone allowed on the channel, or to one user when userId is given. */
async function publish(channel, event, { data, userId } = {}) {
  const message = { channel, event, data, userId: userId ? String(userId) : undefined };
  deliver(message);
  if (!config.realtimeFanout) return;
  try {
    await RealtimeEvent.create({ origin: INSTANCE, message });
  } catch (err) {
    console.error('[realtime] could not share event', err.message);
  }
}

// Picks up events published by other instances while at least one browser is connected here.
function startFanout() {
  let since = new Date();
  const seen = new Set();
  let busy = false;
  return setInterval(async () => {
    if (busy) return;
    if (!clients.size) {
      since = new Date();
      return;
    }
    busy = true;
    try {
      // Looks back a few seconds because clocks differ between instances.
      const from = new Date(since.getTime() - 5000);
      const events = await RealtimeEvent.find({ createdAt: { $gte: from }, origin: { $ne: INSTANCE } }).sort({ createdAt: 1 }).lean();
      const current = new Set(events.map((e) => e._id.toString()));
      for (const e of events) {
        if (seen.has(e._id.toString())) continue;
        seen.add(e._id.toString());
        deliver(e.message);
        if (e.createdAt > since) since = e.createdAt;
      }
      // Entries that fell out of the look-back window can no longer come back.
      for (const key of seen) if (!current.has(key)) seen.delete(key);
    } catch (err) {
      console.error('[realtime] could not read shared events', err.message);
    } finally {
      busy = false;
    }
  }, FANOUT_MS);
}

function originAllowed(req) {
  const { origin } = req.headers;
  if (!origin) return true;
  if (config.corsOrigins.includes(origin)) return true;
  try {
    return new URL(origin).host === (req.headers['x-forwarded-host'] || req.headers.host);
  } catch {
    return false;
  }
}

async function identify(req) {
  const cookie = (req.headers.cookie || '')
    .split(';')
    .map((c) => c.trim())
    .find((c) => c.startsWith(`${SESSION_COOKIE}=`));
  if (!cookie) return null;
  let payload;
  try {
    payload = jwt.verify(decodeURIComponent(cookie.slice(SESSION_COOKIE.length + 1)), config.jwtSecret);
  } catch {
    return null;
  }
  const user = await User.findById(payload.sub).select('status').lean();
  if (user?.status !== ACCOUNT_STATUS.ACTIVE) return null;
  return { userId: payload.sub, role: payload.role, expiresAt: payload.exp * 1000 };
}

/** Accepts WebSocket connections on an HTTP server. Returns a function that stops the gateway. */
function attach(server, { ready = async () => {} } = {}) {
  const wss = new WebSocketServer({ noServer: true, maxPayload: 1024 });

  server.on('upgrade', async (req, socket, head) => {
    socket.on('error', () => socket.destroy());
    let who = null;
    try {
      const { pathname } = new URL(req.url, 'http://localhost');
      if (pathname === PATH && originAllowed(req)) {
        await ready();
        who = await identify(req);
      }
    } catch (err) {
      console.error('[realtime] connection check failed', err.message);
    }
    if (!who) {
      socket.end('HTTP/1.1 401 Unauthorized\r\nConnection: close\r\n\r\n');
      return;
    }
    wss.handleUpgrade(req, socket, head, (ws) => {
      Object.assign(ws, { userId: who.userId, role: who.role, alive: true });
      clients.add(ws);
      // The browser reconnects with its refreshed cookie; a logged-out one is refused.
      const expiry = setTimeout(() => ws.close(4001, 'session expired'), Math.max(0, who.expiresAt - Date.now()));
      ws.on('pong', () => {
        ws.alive = true;
      });
      ws.on('error', () => ws.terminate());
      ws.on('close', () => {
        clearTimeout(expiry);
        clients.delete(ws);
      });
      ws.send(JSON.stringify({ channel: 'system', event: 'connected' }));
    });
  });

  const ping = setInterval(() => {
    for (const ws of wss.clients) {
      if (!ws.alive) {
        ws.terminate();
        continue;
      }
      ws.alive = false;
      ws.ping();
    }
  }, PING_MS);
  const fanout = config.realtimeFanout ? startFanout() : null;

  return function detach() {
    clearInterval(ping);
    clearInterval(fanout);
    for (const ws of wss.clients) ws.terminate();
    wss.close();
  };
}

module.exports = { publish, attach, PATH };
