// Error handling. Foundation version: turns AppError into JSON and hides everything else
// behind a 500. Zoha's NFR-03 work (S1-21) adds friendly messages for every error type.
const AppError = require('../utils/AppError');

function notFound(req, _res, next) {
  next(AppError.notFound(`No endpoint for ${req.method} ${req.originalUrl}`));
}

function errorHandler(err, req, res, _next) {
  if (err instanceof AppError) {
    const body = { error: { code: err.code, message: err.message } };
    if (err.details) body.error.details = err.details;
    return res.status(err.status).json(body);
  }
  if (err?.code === 11000) {
    return res.status(409).json({ error: { code: 'DUPLICATE', message: 'That value is already in use' } });
  }
  console.error(err);
  return res.status(500).json({ error: { code: 'SERVER_ERROR', message: 'Internal server error' } });
}

module.exports = { notFound, errorHandler };
