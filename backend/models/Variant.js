const mongoose = require('mongoose');

const variantSchema = new mongoose.Schema({
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    sku: { type: String, required: true }, // generated or manual
    name: { type: String, required: true }, // e.g. "T-Shirt - Red - L"
    attributes: { type: Map, of: String }, // { color: "Red", size: "L" }
    costPrice: { type: Number, required: true, min: 0 },
    sellingPrice: { type: Number, required: true, min: 0 },
    stock: { type: Number, default: 0, min: 0 },
    lowStockThreshold: { type: Number, default: 10 },
    tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenant', required: true }
}, { timestamps: true });

// SKU must be unique per tenant
variantSchema.index({ sku: 1, tenantId: 1 }, { unique: true });

module.exports = mongoose.model('Variant', variantSchema);
