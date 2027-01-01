// WebSocket endpoint on Vercel (S2-12): https://vercel.com/docs/functions/websockets
// It is a separate function, so open connections never hold up the REST API in api/index.js.
// Events from that function arrive through MongoDB (see RealtimeEvent). If a connection cannot
// be opened, the portal falls back to refreshing its data every few seconds.
const http = require('http');
const { connectDB } = require('../backend/src/config/db');
const realtime = require('../backend/src/services/realtime');

const server = http.createServer((_req, res) => {
  res.statusCode = 426;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify({ error: { code: 'UPGRADE_REQUIRED', message: 'This endpoint accepts WebSocket connections only.' } }));
});

realtime.attach(server, { ready: connectDB });

module.exports = server;
