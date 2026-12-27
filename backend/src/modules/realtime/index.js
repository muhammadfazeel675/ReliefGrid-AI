// Connects the real-time gateway to the long-running API server (S2-12). On Vercel the gateway
// runs in its own function, api/realtime.js.
const realtime = require('../../services/realtime');
const { bus } = require('../../utils/events');

function setup() {
  if (bus.listeners('server.started').some((l) => l.name === 'attachRealtime')) return;
  bus.on('server.started', function attachRealtime(server) {
    realtime.attach(server);
  });
}

module.exports = { setup };
