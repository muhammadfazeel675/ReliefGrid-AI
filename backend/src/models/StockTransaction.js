const mongoose = require('mongoose');
const { TRANSACTION_TYPES } = require('../config/operations');
const appendOnly = require('./plugins/appendOnly');

// One stock movement (WI-02). Never edited or deleted: a mistake is corrected with a reversal.
const stockTransactionSchema = new mongoose.Schema(
  {
    txId: { type: String, required: true, unique: true },
    warehouse: { type: mongoose.Schema.Types.ObjectId, ref: 'Warehouse', required: true },
    item: { type: mongoose.Schema.Types.ObjectId, ref: 'Item', required: true },
    type: { type: String, enum: TRANSACTION_TYPES, required: true },
    quantity: { type: Number, required: true, min: 1 },
    balanceAfter: { type: Number, required: true, min: 0 },
    // Delivery order id or supplier note.
    reference: { type: String, trim: true, maxlength: 200, default: '' },
    expiresAt: Date,
    reversalOf: { type: mongoose.Schema.Types.ObjectId, ref: 'StockTransaction' },
    recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    recordedByName: { type: String, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

stockTransactionSchema.index({ item: 1, createdAt: 1 });
stockTransactionSchema.index({ warehouse: 1, createdAt: -1 });
// A transaction can be reversed once.
stockTransactionSchema.index({ reversalOf: 1 }, { unique: true, partialFilterExpression: { reversalOf: { $exists: true } } });
stockTransactionSchema.plugin(appendOnly, { message: 'Stock transactions cannot be edited or deleted; record a reversal instead' });

module.exports = mongoose.models.StockTransaction || mongoose.model('StockTransaction', stockTransactionSchema);
