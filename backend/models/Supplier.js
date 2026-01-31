const mongoose = require('mongoose');

const supplierSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String },
    contact: { type: String },
    address: { type: String },
    tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenant', required: true }
}, { timestamps: true });

// Ensure unique supplier name per tenant
supplierSchema.index({ name: 1, tenantId: 1 }, { unique: true });

module.exports = mongoose.model('Supplier', supplierSchema);
