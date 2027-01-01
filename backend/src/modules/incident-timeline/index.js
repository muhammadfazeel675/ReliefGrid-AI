// Incident timeline (IM-05, S2-45), read from the audit log so it cannot differ from it.
const express = require('express');
const AuditLog = require('../../models/AuditLog');
const User = require('../../models/User');
const audit = require('../../services/audit.service');
const service = require('../../services/incident.service');
const asyncHandler = require('../../utils/asyncHandler');
const { validate } = require('../../middleware/validate');
const { authenticate, authorize } = require('../../middleware/auth');
const { ROLE_LABELS } = require('../../config/roles');

const router = express.Router();
const canView = [authenticate, authorize(service.VIEW_ROLES)];
const orderQuery = { query: { order: { type: 'enum', values: ['newest', 'oldest'], default: 'newest' } } };

const title = (s = '') => s.charAt(0).toUpperCase() + s.slice(1).replace(/_/g, ' ');

const ACTIONS = {
  'incident.created': ['Incident created', (d) => `Type ${title(d.type)}, severity ${title(d.severity)}, score ${d.score}`],
  'incident.status_changed': ['Status changed', (d) => `${title(d.from)} to ${title(d.to)}`],
  'incident.severity_changed': ['Severity score changed', (d) => `${title(d.from)} to ${title(d.to)}. Reason: ${d.reason}`],
  'incident.assigned': ['Person assigned', (d) => `${d.name} (${ROLE_LABELS[d.role] || d.role})`],
  'incident.unassigned': ['Person removed', (d) => `${d.name} (${ROLE_LABELS[d.role] || d.role})`],
  'incident.note_added': ['Note added', (d) => d.text],
};

async function timeline(incident, order) {
  const direction = order === 'oldest' ? 1 : -1;
  const entries = await AuditLog.find({ module: 'incidents', recordId: incident._id.toString(), outcome: 'success' })
    .sort({ createdAt: direction, _id: direction })
    .lean();
  const users = await User.find({ _id: { $in: entries.map((e) => e.user).filter(Boolean) } }).select('name').lean();
  const names = new Map(users.map((u) => [u._id.toString(), u.name]));
  return entries.map((e) => {
    const [label, describe] = ACTIONS[e.action] || [e.action, () => ''];
    return {
      id: e._id.toString(),
      action: e.action,
      label,
      detail: describe(e.details || {}),
      userName: names.get(String(e.user)) || e.userEmail || 'System',
      userRole: ROLE_LABELS[e.userRole] || e.userRole,
      at: e.createdAt,
    };
  });
}

router.get(
  '/:incidentId/timeline',
  canView,
  validate(orderQuery),
  asyncHandler(async (req, res) => {
    const incident = await service.load(req.params.incidentId, req.user);
    res.json({ entries: await timeline(incident, req.validatedQuery.order) });
  })
);

router.get(
  '/:incidentId/timeline/export',
  canView,
  validate(orderQuery),
  asyncHandler(async (req, res) => {
    const incident = await service.load(req.params.incidentId, req.user);
    const csv = audit.toCsv(await timeline(incident, req.validatedQuery.order), [
      { label: 'Timestamp', get: (e) => new Date(e.at).toISOString() },
      { label: 'Action', get: (e) => e.label },
      { label: 'Details', get: (e) => e.detail },
      { label: 'User', get: (e) => e.userName },
      { label: 'Role', get: (e) => e.userRole },
    ]);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${incident.incidentId}-timeline.csv"`);
    res.send(csv);
  })
);

module.exports = { basePath: '/incidents', router };
