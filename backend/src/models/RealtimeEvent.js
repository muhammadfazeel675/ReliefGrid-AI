const mongoose = require('mongoose');

// Short-lived copy of each real-time event, so several server instances (Vercel functions) can
// pass events to each other. MongoDB removes the entries after five minutes.
const realtimeEventSchema = new mongoose.Schema({
  origin: { type: String, required: true },
  message: { type: mongoose.Schema.Types.Mixed, required: true },
  createdAt: { type: Date, default: Date.now, expires: 300 },
});

module.exports = mongoose.models.RealtimeEvent || mongoose.model('RealtimeEvent', realtimeEventSchema);
