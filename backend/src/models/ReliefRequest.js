const mongoose = require('mongoose');
const { NEED_TYPES, REQUEST_STATUSES, SEVERITIES } = require('../config/operations');
const { pointSchema } = require('./plugins/geoPoint');

const who = { type: mongoose.Schema.Types.ObjectId, ref: 'User' };

// A household's call for help, sent from the public form without an account (RR-01).
const reliefRequestSchema = new mongoose.Schema(
  {
    referenceNo: { type: String, required: true, unique: true },
    submitterName: { type: String, trim: true, maxlength: 100, default: '' },
    locationText: { type: String, required: true, trim: true, maxlength: 200 },
    location: { type: pointSchema },
    householdSize: { type: Number, required: true, min: 1 },
    needType: { type: String, enum: NEED_TYPES, required: true },
    needDescription: { type: String, required: true, trim: true, maxlength: 2000 },
    urgency: { type: String, enum: SEVERITIES, required: true },
    status: { type: String, enum: REQUEST_STATUSES, default: 'pending' },
    incident: { type: mongoose.Schema.Types.ObjectId, ref: 'Incident' },
    verifiedAt: Date,
    verifiedBy: who,
    assignedTo: who,
    assignments: [{ _id: false, coordinator: who, coordinatorName: String, assignedBy: who, assignedByName: String, at: Date }],
    statusHistory: [{ _id: false, status: String, byName: String, at: Date }],
    notes: [{ _id: false, text: { type: String, maxlength: 2000 }, author: who, authorName: String, authorRole: String, at: Date }],
    submittedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

reliefRequestSchema.index({ status: 1, needType: 1, urgency: 1, submittedAt: -1 });
reliefRequestSchema.index({ incident: 1, submittedAt: -1 });
reliefRequestSchema.index({ assignedTo: 1, status: 1 });

module.exports = mongoose.models.ReliefRequest || mongoose.model('ReliefRequest', reliefRequestSchema);
