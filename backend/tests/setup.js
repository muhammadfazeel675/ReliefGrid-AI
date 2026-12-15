// Every test file gets its own in-memory MongoDB, so tests never touch a real database.
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const { outbox } = require('../src/services/mailer');

let mongo;

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
});

afterEach(async () => {
  outbox.length = 0;
  const collections = await mongoose.connection.db.collections();
  // AuditLog refuses deletes through Mongoose, so collections are dropped at driver level.
  await Promise.all(collections.map((c) => c.deleteMany({})));
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongo) await mongo.stop();
});
