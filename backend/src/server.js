// Starts the API as a long-running server (local development, or any Node host).
const http = require('http');
const config = require('./config/env');
const { connectDB } = require('./config/db');
const { createApp } = require('./app');
const { bus } = require('./utils/events');

async function start() {
  await connectDB();
  const app = createApp();
  const server = http.createServer(app);
  // Lets modules attach to the HTTP server (for example the real-time gateway).
  bus.emit('server.started', server);
  server.listen(config.port, () => {
    console.log(`ReliefGrid API listening on http://localhost:${config.port} (${config.env})`);
  });
}

start().catch((err) => {
  console.error('Failed to start the API:', err.message);
  process.exit(1);
});
