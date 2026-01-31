const mongoose = require('mongoose');

const stockMovementSchema = new mongoose.Schema({
    variantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Variant', required: true },
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' }, // denormalized for easier querying
    quantity: { type: Number, required: true }, // positive for add, negative for sub
    type: {
        type: String,
        enum: ['SALE', 'PURCHASE', 'ADJUSTMENT', 'RETURN'], // PURCHASE = inbound, SALE = outbound, RETURN = inbound/outbound?, ADJUSTMENT= correction
        required: true
    },
    referenceId: { type: String }, // OrderID or PO ID
    reason: { type: String },
    tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenant', required: true }
}, { timestamps: true });

// Index for getting movements for a variant quickly (graph)
stockMovementSchema.index({ variantId: 1, createdAt: -1 });
stockMovementSchema.index({ tenantId: 1, createdAt: -1 });

module.exports = mongoose.model('StockMovement', stockMovementSchema);
