const mongoose = require('mongoose');

const purchaseOrderSchema = new mongoose.Schema({
    orderNumber: { type: String, required: true },
    supplierId: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier', required: true },
    status: {
        type: String,
        enum: ['Draft', 'Sent', 'Confirmed', 'Received', 'Cancelled'],
        default: 'Draft'
    },
    items: [{
        variantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Variant', required: true },
        quantity: { type: Number, required: true, min: 1 },
        unitCost: { type: Number, required: true },
        receivedQuantity: { type: Number, default: 0 }
    }],
    totalAmount: { type: Number, default: 0 },
    expectedDeliveryDate: { type: Date },
    tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenant', required: true }
}, { timestamps: true });

purchaseOrderSchema.index({ orderNumber: 1, tenantId: 1 }, { unique: true });

module.exports = mongoose.model('PurchaseOrder', purchaseOrderSchema);
