const mongoose = require('mongoose');
const appendOnly = require('./plugins/appendOnly');

// Field note on an incident (IM-04). Name and role are copied so a note keeps showing who
// wrote it, in which role, even if the account changes later.
const incidentNoteSchema = new mongoose.Schema(
  {
    incident: { type: mongoose.Schema.Types.ObjectId, ref: 'Incident', required: true },
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    authorName: { type: String, required: true },
    authorRole: { type: String, required: true },
    text: { type: String, required: true, trim: true, maxlength: 2000 },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

incidentNoteSchema.index({ incident: 1, createdAt: -1 });
incidentNoteSchema.plugin(appendOnly, { message: 'Incident notes cannot be edited or deleted' });

module.exports = mongoose.models.IncidentNote || mongoose.model('IncidentNote', incidentNoteSchema);
