// Notes thread on an incident (IM-04, S2-43). Notes can be added and read, never changed.
const express = require('express');
const IncidentNote = require('../../models/IncidentNote');
const service = require('../../services/incident.service');
const realtime = require('../../services/realtime');
const AppError = require('../../utils/AppError');
const asyncHandler = require('../../utils/asyncHandler');
const { validate } = require('../../middleware/validate');
const { authenticate, authorize } = require('../../middleware/auth');
const { ROLE_LABELS } = require('../../config/roles');

const router = express.Router();
const canView = [authenticate, authorize(service.VIEW_ROLES)];

function serialize(n) {
  return { id: n._id.toString(), text: n.text, authorName: n.authorName, authorRole: ROLE_LABELS[n.authorRole] || n.authorRole, createdAt: n.createdAt };
}

router.get(
  '/:incidentId/notes',
  canView,
  asyncHandler(async (req, res) => {
    const incident = await service.load(req.params.incidentId, req.user);
    const notes = await IncidentNote.find({ incident: incident._id }).sort({ createdAt: -1 }).limit(500).lean();
    res.json({ notes: notes.map(serialize) });
  })
);

router.post(
  '/:incidentId/notes',
  canView,
  validate({ body: { text: { type: 'text', max: 2000, label: 'Note' } } }),
  asyncHandler(async (req, res) => {
    if (!req.body.text) throw AppError.badRequest('Note cannot be empty', { text: 'Note cannot be empty' });
    const incident = await service.load(req.params.incidentId, req.user);
    const note = await IncidentNote.create({
      incident: incident._id,
      author: req.user.id,
      authorName: req.user.name,
      authorRole: req.user.role,
      text: req.body.text,
    });
    await service.log(incident, 'incident.note_added', { user: req.user, req, details: { text: note.text } });
    await realtime.publish('incidents', 'note_added');
    res.status(201).json({ note: serialize(note) });
  })
);

module.exports = { basePath: '/incidents', router };
