// Relief requests (RR-01, RR-05, RR-06, RR-09, RR-10).
const mongoose = require('mongoose');
const Incident = require('../models/Incident');
const ReliefRequest = require('../models/ReliefRequest');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const audit = require('./audit.service');
const realtime = require('./realtime');
const incidents = require('./incident.service');
const { notify } = require('./notification.service');
const { nextId } = require('../models/Counter');
const { toPoint, fromPoint, distanceKm } = require('../models/plugins/geoPoint');
const { contains, dateRange } = require('../utils/search');
const { ROLES, ADMIN_ROLES, ROLE_LABELS, ACCOUNT_STATUS } = require('../config/roles');
const { CLOSED_STATUS, NEED_TYPES, REQUEST_STATUSES } = require('../config/operations');

const VIEW_ROLES = [...ADMIN_ROLES, ROLES.FIELD_COORDINATOR];
// A coordinator already working on an open incident this close counts as "nearby" (RR-06).
const NEARBY_KM = 100;

// Starting urgency until the AI classifier takes over in a later sprint (RR-02).
function initialUrgency({ needType, householdSize }) {
  if (needType === 'medical') return 'high';
  if (['food', 'water', 'shelter'].includes(needType)) return householdSize >= 10 ? 'high' : 'medium';
  return 'low';
}

// Administrators see every request; a coordinator sees the ones assigned to them.
function scope(user) {
  return ADMIN_ROLES.includes(user.role) ? {} : { assignedTo: user._id };
}

function serialize(r) {
  return {
    id: r._id.toString(),
    referenceNo: r.referenceNo,
    submitterName: r.submitterName,
    locationText: r.locationText,
    ...fromPoint(r.location),
    householdSize: r.householdSize,
    needType: r.needType,
    needDescription: r.needDescription,
    urgency: r.urgency,
    status: r.status,
    verified: Boolean(r.verifiedAt),
    submittedAt: r.submittedAt,
    incident: r.incident ? { incidentId: r.incident.incidentId, name: r.incident.name } : null,
    assignedTo: r.assignedTo ? { id: r.assignedTo._id.toString(), name: r.assignedTo.name } : null,
  };
}

function serializeDetail(r) {
  return {
    ...serialize(r),
    // These three come from AI features planned for later sprints (RR-02, RR-03, RR-04).
    classification: null,
    duplicateFlag: null,
    priorityScore: null,
    verifiedAt: r.verifiedAt || null,
    verifiedByName: r.verifiedBy?.name || '',
    assignments: r.assignments.map((a) => ({ coordinatorName: a.coordinatorName, assignedByName: a.assignedByName, at: a.at })),
    statusHistory: r.statusHistory.map((s) => ({ status: s.status, byName: s.byName, at: s.at })),
    notes: r.notes.map((n) => ({ text: n.text, authorName: n.authorName, authorRole: ROLE_LABELS[n.authorRole] || n.authorRole, at: n.at })),
  };
}

const withPeople = (query) => query.populate('incident', 'incidentId name').populate('assignedTo', 'name');

async function load(referenceNo, user) {
  const request = await withPeople(ReliefRequest.findOne({ referenceNo, ...scope(user) })).populate('verifiedBy', 'name');
  if (!request) throw AppError.notFound('Request not found');
  return request;
}

async function submitPublic({ lat, lng, ...fields }, { req }) {
  const location = toPoint({ lat, lng });
  const incident = await incidents.findForLocation({ location, locationText: fields.locationText });
  const now = new Date();
  const request = await ReliefRequest.create({
    ...fields,
    location,
    referenceNo: await nextId('RG', now),
    urgency: initialUrgency(fields),
    incident: incident?._id,
    submittedAt: now,
    statusHistory: [{ status: 'pending', byName: 'Public form', at: now }],
  });
  await audit.record({
    action: 'request.submitted',
    module: 'requests',
    recordId: request._id,
    details: { referenceNo: request.referenceNo, needType: request.needType, incidentId: incident?.incidentId },
    req,
  });
  await realtime.publish('requests', 'created');
  return request;
}

async function buildFilter({ q, needType, urgency, status, incident, coordinator, location, from, to }, user) {
  const and = [scope(user)];
  if (q) and.push({ $or: [{ referenceNo: contains(q) }, { submitterName: contains(q) }, { locationText: contains(q) }] });
  if (needType) and.push({ needType });
  if (urgency) and.push({ urgency });
  if (status) and.push({ status });
  if (coordinator) and.push({ assignedTo: new mongoose.Types.ObjectId(coordinator) });
  if (location) and.push({ locationText: contains(location) });
  if (incident) {
    const found = await Incident.findOne({ incidentId: incident }).select('_id').lean();
    and.push({ incident: found?._id || new mongoose.Types.ObjectId() });
  }
  const submitted = dateRange(from, to);
  if (submitted) and.push({ submittedAt: submitted });
  return { $and: and };
}

async function search(filters, user, limit = 500) {
  const filter = await buildFilter(filters, user);
  const [items, total] = await Promise.all([
    withPeople(ReliefRequest.find(filter).sort({ submittedAt: -1 }).limit(limit)).lean(),
    ReliefRequest.countDocuments(filter),
  ]);
  return { items, total };
}

/** Counts by status and need type for the dashboard, under the same filters as the list (RR-05). */
async function statusCounts(filters, user) {
  const [result] = await ReliefRequest.aggregate([
    { $match: await buildFilter(filters, user) },
    {
      $facet: {
        status: [{ $group: { _id: '$status', n: { $sum: 1 } } }],
        needType: [{ $group: { _id: '$needType', n: { $sum: 1 } } }],
      },
    },
  ]);
  const fill = (keys, groups) => Object.fromEntries(keys.map((k) => [k, groups.find((g) => g._id === k)?.n || 0]));
  const byStatus = fill(REQUEST_STATUSES, result.status);
  return { total: Object.values(byStatus).reduce((a, b) => a + b, 0), byStatus, byNeedType: fill(NEED_TYPES, result.needType) };
}

/** An administrator confirms the request is genuine. Only verified requests can be assigned. */
async function verify(request, { user, req }) {
  const now = new Date();
  const saved = await ReliefRequest.updateOne(
    { _id: request._id, verifiedAt: null },
    { verifiedAt: now, verifiedBy: user.id, status: 'in_review', $push: { statusHistory: { status: 'in_review', byName: user.name, at: now } } }
  );
  if (!saved.modifiedCount) throw AppError.conflict('Request is already verified');
  await audit.record({ action: 'request.verified', module: 'requests', recordId: request._id, actor: user, details: { referenceNo: request.referenceNo }, req });
  await realtime.publish('requests', 'updated');
}

/** Active coordinators with their open workload, and whether they already work near the request. */
async function availableCoordinators(request) {
  const [people, loads, openIncidents] = await Promise.all([
    User.find({ role: ROLES.FIELD_COORDINATOR, status: ACCOUNT_STATUS.ACTIVE }).select('name email organization').lean(),
    ReliefRequest.aggregate([{ $match: { status: 'assigned' } }, { $group: { _id: '$assignedTo', n: { $sum: 1 } } }]),
    Incident.find({ status: { $ne: CLOSED_STATUS }, 'assignments.role': ROLES.FIELD_COORDINATOR }).select('location assignments').lean(),
  ]);
  const requestCount = new Map(loads.map((l) => [String(l._id), l.n]));
  const linkedIncident = request.incident?._id?.toString();
  return people
    .map((p) => {
      const mine = openIncidents.filter((i) => i.assignments.some((a) => a.user.equals(p._id)));
      return {
        id: p._id.toString(),
        name: p.name,
        organization: p.organization,
        openRequests: requestCount.get(p._id.toString()) || 0,
        openIncidents: mine.length,
        nearby: mine.some(
          (i) => i._id.toString() === linkedIncident || (request.location && distanceKm(i.location, request.location) <= NEARBY_KM)
        ),
      };
    })
    .sort((a, b) => b.nearby - a.nearby || a.openRequests - b.openRequests || a.name.localeCompare(b.name));
}

async function assign(request, coordinatorId, { user, req }) {
  if (request.assignedTo) throw AppError.conflict('Request is already assigned', 'ALREADY_ASSIGNED');
  if (!request.verifiedAt) throw AppError.conflict('Verify this request before assigning it', 'NOT_VERIFIED');
  const coordinator = await User.findOne({ _id: coordinatorId, role: ROLES.FIELD_COORDINATOR, status: ACCOUNT_STATUS.ACTIVE });
  if (!coordinator) throw AppError.badRequest('Choose an active field coordinator', { coordinatorId: 'Choose an active field coordinator' });
  const now = new Date();
  // The filter makes sure only one of two administrators assigning at once succeeds.
  const saved = await ReliefRequest.updateOne(
    { _id: request._id, assignedTo: null },
    {
      assignedTo: coordinator._id,
      status: 'assigned',
      $push: {
        assignments: { coordinator: coordinator._id, coordinatorName: coordinator.name, assignedBy: user.id, assignedByName: user.name, at: now },
        statusHistory: { status: 'assigned', byName: user.name, at: now },
      },
    }
  );
  if (!saved.modifiedCount) throw AppError.conflict('Request is already assigned', 'ALREADY_ASSIGNED');
  await audit.record({
    action: 'request.assigned',
    module: 'requests',
    recordId: request._id,
    actor: user,
    details: { referenceNo: request.referenceNo, coordinator: coordinator.name, email: coordinator.email },
    req,
  });
  await notify(coordinator, {
    title: `Relief request ${request.referenceNo} assigned to you`,
    message: `${user.name} assigned you a ${request.needType} request for ${request.householdSize} people in ${request.locationText}.`,
    link: `/requests/${request.referenceNo}`,
    linkLabel: 'Open request',
  });
  await realtime.publish('requests', 'updated');
}

async function addNote(request, text, { user, req }) {
  await ReliefRequest.updateOne(
    { _id: request._id },
    { $push: { notes: { text, author: user.id, authorName: user.name, authorRole: user.role, at: new Date() } } }
  );
  await audit.record({ action: 'request.note_added', module: 'requests', recordId: request._id, actor: user, details: { referenceNo: request.referenceNo, text }, req });
  await realtime.publish('requests', 'updated');
}

module.exports = {
  VIEW_ROLES,
  serialize,
  serializeDetail,
  load,
  submitPublic,
  search,
  statusCounts,
  verify,
  availableCoordinators,
  assign,
  addNote,
};
