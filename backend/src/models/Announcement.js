const mongoose = require('mongoose');

// Operational announcement shown on every dashboard (RA-05). After its expiry date it moves
// to the archive; it is never deleted.
const announcementSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 150 },
    body: { type: String, required: true, trim: true, maxlength: 5000 },
    expiresAt: Date,
    postedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    postedByName: { type: String, default: '' },
  },
  { timestamps: true }
);

announcementSchema.index({ expiresAt: 1, createdAt: -1 });

module.exports = mongoose.models.Announcement || mongoose.model('Announcement', announcementSchema);
