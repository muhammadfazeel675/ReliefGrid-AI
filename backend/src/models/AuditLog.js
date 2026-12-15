const mongoose = require('mongoose');

// Append-only audit trail (AC-09). Entries cannot be edited or deleted through the application:
// every update and delete operation on this model is refused.
const auditLogSchema = new mongoose.Schema(
  {
    action: { type: String, required: true, trim: true },
    module: { type: String, required: true, trim: true },
    recordId: { type: String, default: '' },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    userEmail: { type: String, default: '' },
    userRole: { type: String, default: '' },
    outcome: { type: String, enum: ['success', 'failure'], default: 'success' },
    details: { type: mongoose.Schema.Types.Mixed },
    ip: { type: String, default: '' },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

auditLogSchema.index({ createdAt: -1 });
auditLogSchema.index({ user: 1, createdAt: -1 });
auditLogSchema.index({ module: 1, action: 1, createdAt: -1 });
auditLogSchema.index({ recordId: 1, createdAt: -1 });

function refuse(next) {
  next(new Error('Audit log entries are immutable'));
}

[
  'updateOne',
  'updateMany',
  'findOneAndUpdate',
  'replaceOne',
  'deleteOne',
  'deleteMany',
  'findOneAndDelete',
  'findOneAndReplace',
].forEach((op) => auditLogSchema.pre(op, { document: false, query: true }, refuse));

auditLogSchema.pre('save', function blockEdits(next) {
  if (!this.isNew) return refuse(next);
  return next();
});

auditLogSchema.pre('deleteOne', { document: true, query: false }, refuse);

module.exports = mongoose.models.AuditLog || mongoose.model('AuditLog', auditLogSchema);
