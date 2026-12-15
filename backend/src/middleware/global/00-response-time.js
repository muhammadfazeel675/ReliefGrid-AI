// Response-time logging (NFR-01, S1-40). Adds a Server-Timing header to every response and
// warns on the console when a read takes longer than the one-second target.
const config = require('../../config/env');

const SLOW_MS = 1000;

module.exports = function applyResponseTime(app) {
  app.use((req, res, next) => {
    const start = process.hrtime.bigint();
    const writeHead = res.writeHead;
    res.writeHead = function timedWriteHead(...args) {
      const ms = Number(process.hrtime.bigint() - start) / 1e6;
      res.setHeader('Server-Timing', `app;dur=${ms.toFixed(1)}`);
      res.setHeader('X-Response-Time', `${ms.toFixed(1)}ms`);
      if (!config.isTest && (ms > SLOW_MS || process.env.LOG_TIMINGS === 'true')) {
        console.log(`[timing] ${req.method} ${req.originalUrl} ${res.statusCode} ${ms.toFixed(1)}ms${ms > SLOW_MS ? ' SLOW' : ''}`);
      }
      return writeHead.apply(this, args);
    };
    next();
  });
};
