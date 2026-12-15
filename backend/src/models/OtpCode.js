const mongoose = require('mongoose');

// One-time password challenge for email MFA (AC-04). The client only holds challengeId;
// the six-digit code itself is stored as a hash.
const otpCodeSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    challengeId: { type: String, required: true, unique: true },
    codeHash: { type: String, required: true },
    expiresAt: { type: Date, required: true },
    attempts: { type: Number, default: 0 },
    status: { type: String, enum: ['pending', 'used', 'locked', 'expired'], default: 'pending' },
  },
  { timestamps: true }
);

otpCodeSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 86400 });

module.exports = mongoose.models.OtpCode || mongoose.model('OtpCode', otpCodeSchema);
