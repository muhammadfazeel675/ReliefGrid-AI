const mongoose = require('mongoose');

// Current balance of one item in one warehouse. Changed only by the inventory service.
const inventoryLevelSchema = new mongoose.Schema(
  {
    warehouse: { type: mongoose.Schema.Types.ObjectId, ref: 'Warehouse', required: true },
    item: { type: mongoose.Schema.Types.ObjectId, ref: 'Item', required: true },
    quantity: { type: Number, required: true, default: 0, min: 0 },
    // Earliest expiry date entered on a stock-in while stock is held (per-batch expiry is WI-06).
    expiresAt: Date,
  },
  { timestamps: true }
);

inventoryLevelSchema.index({ warehouse: 1, item: 1 }, { unique: true });

module.exports = mongoose.models.InventoryLevel || mongoose.model('InventoryLevel', inventoryLevelSchema);
