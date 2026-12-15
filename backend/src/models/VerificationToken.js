const mongoose = require('mongoose');

// Email verification link token (AC-03). Valid for 24 hours, single use.
const verificationTokenSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    tokenHash: { type: String, required: true, unique: true },
    expiresAt: { type: Date, required: true },
    usedAt: Date,
  },
  { timestamps: true }
);

// MongoDB removes expired tokens a day after expiry.
verificationTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 86400 });

module.exports =
  mongoose.models.VerificationToken || mongoose.model('VerificationToken', verificationTokenSchema);
