const mongoose = require('mongoose');
const { pointSchema } = require('./plugins/geoPoint');

// Volunteer profile (VS-01). Name, email, phone and organization stay on the user account, so
// they are kept in one place; this record adds what coordinators search by.
const volunteerSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    skills: { type: [String], default: [] },
    locationText: { type: String, trim: true, maxlength: 200, default: '' },
    location: { type: pointSchema },
    // Unavailable until the volunteer says otherwise (VS-03).
    available: { type: Boolean, default: false },
    availabilityHistory: [{ _id: false, available: Boolean, at: Date }],
    // Filled by volunteer tasks and hours logging in later sprints (VS-02, VS-04).
    activeAssignments: { type: Number, default: 0 },
    hoursLogged: { type: Number, default: 0 },
  },
  { timestamps: true }
);

volunteerSchema.index({ available: 1, skills: 1 });

module.exports = mongoose.models.Volunteer || mongoose.model('Volunteer', volunteerSchema);
