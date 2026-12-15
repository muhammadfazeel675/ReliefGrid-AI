// Vercel serverless entry point (S1-19). Vercel sends every /api/* request here; the Express
// app from backend/ handles it. The database connection is reused between invocations.
const { createApp } = require('../backend/src/app');
const { connectDB } = require('../backend/src/config/db');

const app = createApp();

module.exports = async (req, res) => {
  try {
    await connectDB();
  } catch (err) {
    console.error('Database connection failed', err.message);
    res.statusCode = 503;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: { code: 'DB_UNAVAILABLE', message: 'The service is temporarily unavailable. Please try again shortly.' } }));
    return;
  }
  app(req, res);
};
