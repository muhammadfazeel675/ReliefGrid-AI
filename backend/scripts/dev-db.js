// Local MongoDB for development and demos when MongoDB is not installed and Atlas is not set up.
// Runs a real mongod on port 27017 and keeps data in backend/.dev-db between runs.
// Usage: `npm run dev:db` in one terminal, then `npm run dev` in another.
const fs = require('fs');
const path = require('path');
const { MongoMemoryServer } = require('mongodb-memory-server');

const dbPath = path.join(__dirname, '..', '.dev-db');
fs.mkdirSync(dbPath, { recursive: true });

(async () => {
  const server = await MongoMemoryServer.create({
    instance: { port: Number(process.env.DEV_DB_PORT) || 27017, dbPath, storageEngine: 'wiredTiger' },
  });
  console.log(`Development MongoDB running at ${server.getUri()} (data in backend/.dev-db)`);
  console.log('Press Ctrl+C to stop.');
  const stop = async () => {
    await server.stop({ doCleanup: false });
    process.exit(0);
  };
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
})().catch((err) => {
  console.error('Could not start the development database:', err.message);
  process.exit(1);
});
