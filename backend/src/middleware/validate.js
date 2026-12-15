// Server-side validation and sanitization (NFR-06).
// Every data-modifying endpoint declares a schema; the request is checked independently of
// the client, unknown fields are dropped, and operator keys used for NoSQL injection are removed.
const mongoose = require('mongoose');
const AppError = require('../utils/AppError');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PASSWORD_RULES = [
  { re: /.{8,}/, message: 'at least 8 characters' },
  { re: /[A-Z]/, message: 'an uppercase letter' },
  { re: /[a-z]/, message: 'a lowercase letter' },
  { re: /[0-9]/, message: 'a number' },
  { re: /[^A-Za-z0-9]/, message: 'a symbol' },
];

function passwordProblems(value) {
  if (typeof value !== 'string') return ['a password'];
  const problems = PASSWORD_RULES.filter((r) => !r.re.test(value)).map((r) => r.message);
  if (value.length > 128) problems.push('no more than 128 characters');
  return problems;
}

// Removes keys that start with "$" or contain "." anywhere in a nested object.
function stripOperators(value) {
  if (Array.isArray(value)) return value.map(stripOperators);
  if (value && typeof value === 'object' && !(value instanceof Date)) {
    const clean = {};
    for (const [key, v] of Object.entries(value)) {
      if (key.startsWith('$') || key.includes('.')) continue;
      clean[key] = stripOperators(v);
    }
    return clean;
  }
  return value;
}

// Trims and removes HTML tags so stored text cannot carry markup or scripts.
function cleanString(value) {
  return String(value)
    .replace(/<[^>]*>/g, '')
    .replace(/[<>]/g, '')
    .trim();
}

function checkField(name, rule, raw) {
  const label = rule.label || name;
  const empty = raw === undefined || raw === null || raw === '';
  if (empty) {
    if (rule.required) return { error: `${label} is required` };
    return { skip: true };
  }

  switch (rule.type) {
    case 'string':
    case 'text': {
      if (typeof raw !== 'string' && typeof raw !== 'number') return { error: `${label} must be text` };
      const v = cleanString(raw);
      if (rule.required && !v) return { error: `${label} is required` };
      if (rule.min && v.length < rule.min) return { error: `${label} must be at least ${rule.min} characters` };
      if (rule.max && v.length > rule.max) return { error: `${label} must be at most ${rule.max} characters` };
      if (rule.pattern && !rule.pattern.test(v)) return { error: rule.patternMessage || `${label} is not valid` };
      return { value: v };
    }
    case 'email': {
      const v = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
      if (!EMAIL_RE.test(v) || v.length > 254) return { error: `${label} must be a valid email address` };
      return { value: v };
    }
    case 'password': {
      // Passwords are not trimmed or stripped: every character counts.
      if (rule.checkStrength === false) {
        if (typeof raw !== 'string' || raw.length > 128) return { error: `${label} is not valid` };
        return { value: raw };
      }
      const problems = passwordProblems(raw);
      if (problems.length) return { error: `${label} must contain ${problems.join(', ')}` };
      return { value: raw };
    }
    case 'enum': {
      if (!rule.values.includes(raw)) return { error: `${label} must be one of: ${rule.values.join(', ')}` };
      return { value: raw };
    }
    case 'number':
    case 'integer': {
      const v = typeof raw === 'number' ? raw : Number(raw);
      if (!Number.isFinite(v)) return { error: `${label} must be a number` };
      if (rule.type === 'integer' && !Number.isInteger(v)) return { error: `${label} must be a whole number` };
      if (rule.min !== undefined && v < rule.min) return { error: `${label} must be at least ${rule.min}` };
      if (rule.max !== undefined && v > rule.max) return { error: `${label} must be at most ${rule.max}` };
      return { value: v };
    }
    case 'boolean': {
      if (raw === true || raw === 'true') return { value: true };
      if (raw === false || raw === 'false') return { value: false };
      return { error: `${label} must be true or false` };
    }
    case 'date': {
      const d = new Date(raw);
      if (Number.isNaN(d.getTime())) return { error: `${label} must be a valid date` };
      return { value: d };
    }
    case 'objectId': {
      if (!mongoose.Types.ObjectId.isValid(String(raw))) return { error: `${label} is not a valid id` };
      return { value: String(raw) };
    }
    case 'array': {
      const arr = Array.isArray(raw) ? raw : String(raw).split(',');
      if (rule.max && arr.length > rule.max) return { error: `${label} has too many entries` };
      if (rule.min && arr.length < rule.min) return { error: `${label} needs at least ${rule.min} entries` };
      const out = [];
      for (const item of arr) {
        const r = checkField(name, { ...rule.items, label }, item);
        if (r.error) return r;
        if (!r.skip) out.push(r.value);
      }
      return { value: out };
    }
    case 'object': {
      if (typeof raw !== 'object' || Array.isArray(raw)) return { error: `${label} must be an object` };
      const r = checkObject(rule.fields, raw);
      if (r.errors.length) return { error: r.errors.join('; ') };
      return { value: r.value };
    }
    default:
      throw new Error(`Unknown validation type "${rule.type}" for ${name}`);
  }
}

function checkObject(schema, input = {}) {
  const value = {};
  const errors = [];
  const fieldErrors = {};
  for (const [name, rule] of Object.entries(schema)) {
    const result = checkField(name, rule, input[name]);
    if (result.error) {
      errors.push(result.error);
      fieldErrors[name] = result.error;
    } else if (!result.skip) {
      value[name] = result.value;
    } else if (rule.default !== undefined) {
      value[name] = rule.default;
    }
  }
  return { value, errors, fieldErrors };
}

/**
 * validate({ body, query, params }) returns middleware that checks each part against its schema.
 * Validated values replace req.body / req.query / req.params (only declared fields are kept).
 */
function validate(schemas) {
  return (req, _res, next) => {
    const allErrors = {};
    for (const part of ['params', 'query', 'body']) {
      if (!schemas[part]) continue;
      const { value, fieldErrors } = checkObject(schemas[part], req[part] || {});
      Object.assign(allErrors, fieldErrors);
      if (part === 'query') {
        // req.query is a getter in Express 5 style setups; keep a validated copy instead.
        req.validatedQuery = value;
      } else {
        req[part] = value;
      }
    }
    if (Object.keys(allErrors).length) {
      return next(AppError.badRequest('Please correct the highlighted fields', allErrors));
    }
    return next();
  };
}

// Global middleware: removes NoSQL operator keys from every request.
function sanitizeRequest(req, _res, next) {
  if (req.body) req.body = stripOperators(req.body);
  if (req.params) req.params = stripOperators(req.params);
  if (req.query) {
    const clean = stripOperators(req.query);
    for (const key of Object.keys(req.query)) {
      if (!(key in clean)) delete req.query[key];
    }
  }
  next();
}

module.exports = {
  validate,
  sanitizeRequest,
  stripOperators,
  cleanString,
  passwordProblems,
  checkObject,
  EMAIL_RE,
};
