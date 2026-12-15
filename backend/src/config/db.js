const mongoose = require('mongoose');
const config = require('./env');

mongoose.set('strictQuery', true);

let connecting = null;

// Reuses one connection, which also suits serverless functions on Vercel.
async function connectDB(uri = config.mongoUri) {
  if (mongoose.connection.readyState === 1) return mongoose.connection;
  if (!connecting) {
    connecting = mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 }).finally(() => {
      connecting = null;
    });
  }
  await connecting;
  return mongoose.connection;
}

async function disconnectDB() {
  await mongoose.disconnect();
}

module.exports = { connectDB, disconnectDB };
