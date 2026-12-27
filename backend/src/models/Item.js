const mongoose = require('mongoose');

// Relief item catalogue, filled by `npm run seed:items` (S2-25).
const itemSchema = new mongoose.Schema(
  {
    itemCode: { type: String, required: true, unique: true, uppercase: true, trim: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    category: { type: String, required: true, trim: true, maxlength: 60 },
    unit: { type: String, required: true, trim: true, maxlength: 30 },
    // Stock at or below this level is flagged as low on the dashboard (WI-03).
    lowStockThreshold: { type: Number, default: 20, min: 0 },
  },
  { timestamps: true }
);

itemSchema.index({ name: 1 });

module.exports = mongoose.models.Item || mongoose.model('Item', itemSchema);
