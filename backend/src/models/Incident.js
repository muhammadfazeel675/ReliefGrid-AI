const mongoose = require('mongoose');
const { INCIDENT_TYPES, SEVERITIES, REMOTENESS, INCIDENT_STATUSES } = require('../config/operations');
const { pointSchema } = require('./plugins/geoPoint');

const assignmentSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    role: { type: String, required: true },
    assignedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    assignedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const overrideSchema = new mongoose.Schema(
  { reason: String, by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, byName: String, at: Date },
  { _id: false }
);

// The central record of a response (IM-01). Notes live in IncidentNote and history in AuditLog.
const incidentSchema = new mongoose.Schema(
  {
    incidentId: { type: String, required: true, unique: true },
    name: { type: String, required: true, maxlength: 250 },
    type: { type: String, enum: INCIDENT_TYPES, required: true },
    description: { type: String, trim: true, maxlength: 3000, default: '' },
    locationText: { type: String, required: true, trim: true, maxlength: 200 },
    location: { type: pointSchema, required: true },
    // Level chosen by the administrator on the form.
    severity: { type: String, enum: SEVERITIES, required: true },
    affectedPopulation: { type: Number, required: true, min: 0 },
    injuriesReported: { type: Boolean, default: false },
    remoteness: { type: String, enum: REMOTENESS, required: true },
    // Rule-based score (IM-02). `level` is what is shown; `computedLevel` keeps the original.
    score: {
      value: { type: Number, required: true },
      level: { type: String, enum: SEVERITIES, required: true },
      computedLevel: { type: String, enum: SEVERITIES, required: true },
      factors: [{ _id: false, label: String, points: Number }],
      override: { type: overrideSchema },
    },
    status: { type: String, enum: INCIDENT_STATUSES, default: 'reported' },
    resolvedAt: Date,
    assignments: { type: [assignmentSchema], default: [] },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

incidentSchema.index({ location: '2dsphere' });
incidentSchema.index({ status: 1, type: 1, severity: 1, createdAt: -1 });
incidentSchema.index({ 'assignments.user': 1 });

module.exports = mongoose.models.Incident || mongoose.model('Incident', incidentSchema);
