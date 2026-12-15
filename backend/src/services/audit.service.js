// Audit service (AC-09). Other modules call record() for every consequential action.
const mongoose = require('mongoose');
const AuditLog = require('../models/AuditLog');

function clientIp(req) {
  if (!req) return '';
  return (req.headers?.['x-forwarded-for'] || '').split(',')[0].trim() || req.ip || '';
}

/**
 * Records one audit entry. Never throws: a failure to log is reported on the console but
 * does not break the user's action.
 * @param {object} entry
 * @param {string} entry.action   e.g. "account.created"
 * @param {string} entry.module   e.g. "accounts"
 * @param {string} [entry.recordId]
 * @param {object} [entry.actor]  { id|_id, email, role } of the user performing the action
 * @param {'success'|'failure'} [entry.outcome]
 * @param {object} [entry.details]
 * @param {object} [entry.req]    Express request, for the client IP
 */
async function record({ action, module, recordId, actor, outcome = 'success', details, req }) {
  try {
    const actorId = actor?.id || actor?._id;
    return await AuditLog.create({
      action,
      module,
      recordId: recordId ? String(recordId) : '',
      user: actorId && mongoose.Types.ObjectId.isValid(String(actorId)) ? actorId : undefined,
      userEmail: actor?.email || '',
      userRole: actor?.role || '',
      outcome,
      details,
      ip: clientIp(req),
    });
  } catch (err) {
    console.error('[audit] failed to record entry', action, err.message);
    return null;
  }
}

function buildFilter({ user, action, module, recordId, outcome, from, to } = {}) {
  const filter = {};
  if (user) {
    if (mongoose.Types.ObjectId.isValid(user)) filter.user = user;
    else filter.userEmail = String(user).toLowerCase();
  }
  if (action) filter.action = action;
  if (module) filter.module = module;
  if (recordId) filter.recordId = String(recordId);
  if (outcome) filter.outcome = outcome;
  if (from || to) {
    filter.createdAt = {};
    if (from) filter.createdAt.$gte = new Date(from);
    if (to) {
      const end = new Date(to);
      // A plain date ("2026-11-26") includes the whole day.
      if (/^\d{4}-\d{2}-\d{2}$/.test(String(to))) end.setUTCHours(23, 59, 59, 999);
      filter.createdAt.$lte = end;
    }
  }
  return filter;
}

async function query(filters = {}, { page = 1, limit = 25 } = {}) {
  const filter = buildFilter(filters);
  const [items, total] = await Promise.all([
    AuditLog.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    AuditLog.countDocuments(filter),
  ]);
  return { items, total, page, limit };
}

function csvCell(value) {
  if (value === undefined || value === null) return '';
  let s = typeof value === 'object' ? JSON.stringify(value) : String(value);
  // Prevents spreadsheet formula injection when the CSV is opened in Excel.
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function toCsv(rows, columns) {
  const header = columns.map((c) => csvCell(c.label)).join(',');
  const lines = rows.map((row) => columns.map((c) => csvCell(c.get(row))).join(','));
  return [header, ...lines].join('\r\n');
}

async function exportCsv(filters = {}) {
  const items = await AuditLog.find(buildFilter(filters)).sort({ createdAt: -1 }).limit(50000).lean();
  return toCsv(items, [
    { label: 'Timestamp', get: (r) => new Date(r.createdAt).toISOString() },
    { label: 'User', get: (r) => r.userEmail },
    { label: 'Role', get: (r) => r.userRole },
    { label: 'Module', get: (r) => r.module },
    { label: 'Action', get: (r) => r.action },
    { label: 'Record ID', get: (r) => r.recordId },
    { label: 'Outcome', get: (r) => r.outcome },
    { label: 'Details', get: (r) => r.details },
    { label: 'IP', get: (r) => r.ip },
  ]);
}

module.exports = { record, query, exportCsv, buildFilter, toCsv, csvCell };
