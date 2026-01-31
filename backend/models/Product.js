const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
    name: { type: String, required: true },
    description: { type: String },
    category: { type: String },
    supplierId: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier' },
    imageUrl: { type: String },
    tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenant', required: true }
}, { timestamps: true });

productSchema.index({ name: 1, tenantId: 1 });

module.exports = mongoose.model('Product', productSchema);
