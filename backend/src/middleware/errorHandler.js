// Global error handling (NFR-03). Every error becomes a JSON response with a clear message,
// never a stack trace or a blank page. Unexpected errors are logged with a reference id the
// user can quote to support.
const crypto = require('crypto');
const config = require('../config/env');
const AppError = require('../utils/AppError');

function notFound(req, _res, next) {
  next(AppError.notFound(`No endpoint for ${req.method} ${req.originalUrl}`));
}

function errorHandler(err, req, res, _next) {
  let error = err;

  if (err?.type === 'entity.parse.failed') {
    error = AppError.badRequest('The request body is not valid JSON');
  } else if (err?.type === 'entity.too.large') {
    error = new AppError(413, 'The request is too large', 'PAYLOAD_TOO_LARGE');
  } else if (err?.name === 'ValidationError' && err.errors) {
    const details = {};
    for (const [field, e] of Object.entries(err.errors)) details[field] = e.message;
    error = AppError.badRequest('Please correct the highlighted fields', details);
  } else if (err?.name === 'CastError') {
    error = AppError.badRequest(`Invalid value for ${err.path}`);
  } else if (err?.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || 'value';
    error = AppError.conflict(`That ${field} is already in use`, 'DUPLICATE');
  } else if (!(err instanceof AppError) && !(err?.status && err.status < 500 && err.expose)) {
    const reference = crypto.randomBytes(4).toString('hex');
    console.error(`[error ${reference}]`, req.method, req.originalUrl, err);
    error = new AppError(
      500,
      `Something went wrong on our side. Please try again in a moment. (Reference: ${reference})`,
      'SERVER_ERROR'
    );
    error.reference = reference;
  }

  const status = error.status || 500;
  const body = { error: { code: error.code || 'ERROR', message: error.message } };
  if (error.details) body.error.details = error.details;
  if (error.reference) body.error.reference = error.reference;
  if (!config.isProduction && status >= 500 && err?.stack) body.error.stack = err.stack;
  res.status(status).json(body);
}

module.exports = { notFound, errorHandler };
