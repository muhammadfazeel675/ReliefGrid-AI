const mongoose = require('mongoose');
const { pointSchema } = require('./plugins/geoPoint');

// Storage location (WI-01). Warehouses are deactivated, never deleted.
const warehouseSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    // Lower-case name with a unique index, so "Multan Central" and "multan central" clash.
    nameKey: { type: String, required: true, unique: true },
    address: { type: String, required: true, trim: true, maxlength: 300 },
    location: { type: pointSchema, required: true },
    capacity: { type: Number, required: true, min: 1 },
    manager: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    active: { type: Boolean, default: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

warehouseSchema.index({ manager: 1 });

module.exports = mongoose.models.Warehouse || mongoose.model('Warehouse', warehouseSchema);
