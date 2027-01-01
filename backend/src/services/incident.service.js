// Incident records (IM-01, IM-02, IM-07, IM-08, IM-09).
const Incident = require('../models/Incident');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const audit = require('./audit.service');
const realtime = require('./realtime');
const { notify } = require('./notification.service');
const { scoreSeverity, TYPE_LABELS } = require('./severity');
const { nextId } = require('../models/Counter');
const { toPoint, fromPoint, distanceKm } = require('../models/plugins/geoPoint');
const { contains, dateRange } = require('../utils/search');
const { ROLES, ADMIN_ROLES, ACCOUNT_STATUS } = require('../config/roles');
const { CLOSED_STATUS, nextStatus } = require('../config/operations');

const VIEW_ROLES = [...ADMIN_ROLES, ROLES.FIELD_COORDINATOR, ROLES.WAREHOUSE_MANAGER];
const ASSIGNABLE_ROLES = [ROLES.FIELD_COORDINATOR, ROLES.WAREHOUSE_MANAGER];
// A public request is linked to the closest open incident within this distance (RR-01).
const LINK_RADIUS_KM = 50;

const isAdmin = (user) => ADMIN_ROLES.includes(user.role);

// Administrators see every incident; coordinators and warehouse managers see their own.
function scope(user) {
  return isAdmin(user) ? {} : { 'assignments.user': user._id };
}

function serialize(i) {
  return {
    id: i._id.toString(),
    incidentId: i.incidentId,
    name: i.name,
    type: i.type,
    description: i.description,
    locationText: i.locationText,
    ...fromPoint(i.location),
    severity: i.severity,
    affectedPopulation: i.affectedPopulation,
    injuriesReported: i.injuriesReported,
    remoteness: i.remoteness,
    score: i.score,
    status: i.status,
    nextStatus: nextStatus(i.status),
    createdAt: i.createdAt,
    resolvedAt: i.resolvedAt || null,
    assignments: i.assignments
      .filter((a) => a.user)
      .map((a) => ({
        userId: (a.user._id || a.user).toString(),
        name: a.user.name,
        email: a.user.email,
        role: a.role,
        assignedByName: a.assignedBy?.name || '',
        assignedAt: a.assignedAt,
      })),
  };
}

const withPeople = (query) => query.populate('assignments.user', 'name email').populate('assignments.assignedBy', 'name');

/** Loads an incident by its readable id, only if this user may see it. */
async function load(incidentId, user) {
  const incident = await withPeople(Incident.findOne({ incidentId, ...scope(user) }));
  if (!incident) throw AppError.notFound('Incident not found');
  return incident;
}

/** Audit entries with the incident's _id as recordId make up its timeline (IM-05). */
async function log(incident, action, { user, req, details }) {
  await audit.record({ action, module: 'incidents', recordId: incident._id, actor: user, details: { incidentId: incident.incidentId, ...details }, req });
}

async function create(data, { user, req }) {
  const { lat, lng, ...fields } = data;
  const incident = await Incident.create({
    ...fields,
    incidentId: await nextId('INC'),
    name: `${TYPE_LABELS[fields.type]} in ${fields.locationText}`,
    location: toPoint({ lat, lng }),
    score: scoreSeverity(fields),
    createdBy: user.id,
  });
  await log(incident, 'incident.created', { user, req, details: { type: incident.type, severity: incident.severity, score: incident.score.value } });
  await realtime.publish('incidents', 'created');
  return incident;
}

/** Search and filters (IM-08). Resolved incidents are archived: they show when asked for or searched. */
async function search({ q, type, severity, status, location, from, to, archived }, user, limit = 500) {
  const and = [scope(user)];
  if (q) and.push({ $or: [{ incidentId: contains(q) }, { name: contains(q) }, { locationText: contains(q) }] });
  if (type) and.push({ type });
  if (severity) and.push({ severity });
  if (status) and.push({ status });
  else if (!archived && !q) and.push({ status: { $ne: CLOSED_STATUS } });
  if (location) and.push({ locationText: contains(location) });
  const created = dateRange(from, to);
  if (created) and.push({ createdAt: created });
  const filter = { $and: and };
  const [items, total] = await Promise.all([
    withPeople(Incident.find(filter).sort({ createdAt: -1 }).limit(limit)).lean(),
    Incident.countDocuments(filter),
  ]);
  return { items, total };
}

async function overrideScore(incident, { level, reason }, { user, req }) {
  const from = incident.score.level;
  incident.score.level = level;
  incident.score.override = { reason, by: user.id, byName: user.name, at: new Date() };
  await incident.save();
  await log(incident, 'incident.severity_changed', { user, req, details: { from, to: level, reason } });
  await realtime.publish('incidents', 'updated');
}

async function assignUsers(incident, userIds, { user, req }) {
  if (incident.status === CLOSED_STATUS) throw AppError.conflict('This incident is resolved, so nobody can be assigned to it');
  const current = new Set(incident.assignments.filter((a) => a.user).map((a) => a.user._id.toString()));
  const wanted = [...new Set(userIds)].filter((id) => !current.has(id));
  if (!wanted.length) throw AppError.conflict('Those people are already assigned to this incident');
  const people = await User.find({ _id: { $in: wanted }, role: { $in: ASSIGNABLE_ROLES }, status: ACCOUNT_STATUS.ACTIVE });
  if (people.length !== wanted.length) {
    throw AppError.badRequest('Only active field coordinators and warehouse managers can be assigned', { userIds: 'Choose active field coordinators or warehouse managers' });
  }
  for (const person of people) {
    // The filter keeps two administrators from adding the same person twice.
    const saved = await Incident.updateOne(
      { _id: incident._id, 'assignments.user': { $ne: person._id } },
      { $push: { assignments: { user: person._id, role: person.role, assignedBy: user.id, assignedAt: new Date() } } }
    );
    if (!saved.modifiedCount) continue;
    await log(incident, 'incident.assigned', { user, req, details: { name: person.name, email: person.email, role: person.role } });
    await notify(person, {
      title: `You are assigned to ${incident.incidentId}`,
      message: `${user.name} assigned you to "${incident.name}".`,
      link: `/incidents/${incident.incidentId}`,
      linkLabel: 'Open incident',
    });
  }
  await realtime.publish('incidents', 'updated');
}

async function removeUser(incident, userId, { user, req }) {
  const entry = incident.assignments.find((a) => a.user?._id.toString() === userId);
  if (!entry) throw AppError.notFound('This person is not assigned to the incident');
  await Incident.updateOne({ _id: incident._id }, { $pull: { assignments: { user: userId } } });
  await log(incident, 'incident.unassigned', { user, req, details: { name: entry.user.name, email: entry.user.email, role: entry.role } });
  await realtime.publish('incidents', 'updated');
}

/** Moves the incident to the next step of its lifecycle; any other step is refused (IM-03). */
async function changeStatus(incident, status, { user, req }) {
  const from = incident.status;
  if (nextStatus(from) !== status) {
    const allowed = nextStatus(from);
    throw AppError.conflict(
      allowed ? `An incident that is ${from} can only move to ${allowed}` : 'This incident is resolved and its status can no longer change',
      'INVALID_TRANSITION'
    );
  }
  const saved = await Incident.updateOne({ _id: incident._id, status: from }, { status, ...(status === CLOSED_STATUS && { resolvedAt: new Date() }) });
  if (!saved.modifiedCount) throw AppError.conflict('Someone else has just changed this status. Reload the page to see it.');
  await log(incident, 'incident.status_changed', { user, req, details: { from, to: status } });
  await realtime.publish('incidents', 'updated');
}

/** The open incident a public request belongs to: nearest by map pin, otherwise by place name. */
async function findForLocation({ location, locationText }) {
  const open = { status: { $ne: CLOSED_STATUS } };
  if (location) {
    const nearby = await Incident.find({
      ...open,
      location: { $geoWithin: { $centerSphere: [location.coordinates, LINK_RADIUS_KM / 6371] } },
    }).lean();
    return nearby.sort((a, b) => distanceKm(a.location, location) - distanceKm(b.location, location))[0] || null;
  }
  const text = locationText.toLowerCase();
  const incidents = await Incident.find(open).sort({ createdAt: -1 }).select('locationText incidentId name').lean();
  return incidents.find((i) => text.includes(i.locationText.toLowerCase()) || i.locationText.toLowerCase().includes(text)) || null;
}

module.exports = {
  VIEW_ROLES,
  serialize,
  load,
  log,
  create,
  search,
  overrideScore,
  assignUsers,
  removeUser,
  changeStatus,
  findForLocation,
};
