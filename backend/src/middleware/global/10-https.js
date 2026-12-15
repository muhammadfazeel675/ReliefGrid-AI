// HTTPS enforcement (NFR-02, S1-31).
// In production every plain HTTP request is redirected to HTTPS, and HSTS tells browsers to
// use HTTPS from then on. Vercel terminates TLS and sets x-forwarded-proto, which we trust.
const config = require('../../config/env');

module.exports = function applyHttps(app) {
  if (!config.isProduction) return;
  app.use((req, res, next) => {
    const proto = req.headers['x-forwarded-proto'] || (req.secure ? 'https' : 'http');
    if (proto !== 'https') {
      return res.redirect(308, `https://${req.headers.host}${req.originalUrl}`);
    }
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    return next();
  });
};
