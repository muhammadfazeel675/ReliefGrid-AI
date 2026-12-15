const mongoose = require('mongoose');
const { ALL_ROLES, ACCOUNT_STATUS } = require('../config/roles');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254 },
    // Empty until the user sets a password through the verification link (AC-03).
    passwordHash: { type: String, select: false },
    // Hashes of earlier passwords, so a reset cannot reuse one (AC-07).
    passwordHistory: { type: [String], select: false, default: [] },
    role: { type: String, enum: ALL_ROLES, required: true },
    organization: { type: String, required: true, trim: true, maxlength: 150 },
    phone: { type: String, trim: true, maxlength: 30 },
    status: {
      type: String,
      enum: Object.values(ACCOUNT_STATUS),
      default: ACCOUNT_STATUS.PENDING,
    },
    emailVerifiedAt: Date,
    lastLoginAt: Date,
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

userSchema.index({ role: 1, status: 1 });

userSchema.methods.toSafeJSON = function toSafeJSON() {
  return {
    id: this._id.toString(),
    name: this.name,
    email: this.email,
    role: this.role,
    organization: this.organization,
    phone: this.phone || '',
    status: this.status,
    emailVerifiedAt: this.emailVerifiedAt || null,
    lastLoginAt: this.lastLoginAt || null,
    createdAt: this.createdAt,
  };
};

module.exports = mongoose.models.User || mongoose.model('User', userSchema);
