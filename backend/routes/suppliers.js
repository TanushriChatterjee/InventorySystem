const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const Supplier = require('../models/Supplier');
const PurchaseOrder = require('../models/PurchaseOrder');
const Variant = require('../models/Variant');
const StockMovement = require('../models/StockMovement');
const auth = require('../middleware/auth');

router.use(auth);

// Get Suppliers
router.get('/suppliers', async (req, res) => {
    const suppliers = await Supplier.find({ tenantId: req.user.tenantId });
    res.json(suppliers);
});

// Create Supplier
router.post('/suppliers', async (req, res) => {
    try {
        const supplier = await Supplier.create({ ...req.body, tenantId: req.user.tenantId });
        res.json(supplier);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Get Purchase Orders
router.get('/po', async (req, res) => {
    const pos = await PurchaseOrder.find({ tenantId: req.user.tenantId })
        .populate('supplierId', 'name')
        .sort({ createdAt: -1 });
    res.json(pos);
});

// Create PO
router.post('/po', async (req, res) => {
    try {
        const { supplierId, items } = req.body;
        const orderNumber = `PO-${Date.now()}`;

        // Calculate total
        const totalAmount = items.reduce((sum, item) => sum + (item.unitCost * item.quantity), 0);

        const po = await PurchaseOrder.create({
            orderNumber,
            supplierId,
            items, // [{ variantId, quantity, unitCost }]
            totalAmount,
            status: 'Draft',
            tenantId: req.user.tenantId
        });
        res.json(po);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Receive PO (Stock Increase)
router.post('/po/:id/receive', async (req, res) => {
    const session = await mongoose.startSession();
    session.startTransaction();
    try {
        const po = await PurchaseOrder.findOne({ _id: req.params.id, tenantId: req.user.tenantId }).session(session);
        if (!po) throw new Error('PO not found');
        if (po.status === 'Received') throw new Error('PO already received');

        // Update items stock
        for (const item of po.items) {
            // 1. Update Variant Stock
            await Variant.updateOne(
                { _id: item.variantId },
                { $inc: { stock: item.quantity } }
            ).session(session);

            // 2. Create Movement
            // Need productId, find variant first
            const variant = await Variant.findById(item.variantId).session(session);

            await StockMovement.create([{
                variantId: item.variantId,
                productId: variant.productId,
                quantity: item.quantity,
                type: 'PURCHASE',
                referenceId: po.orderNumber,
                tenantId: req.user.tenantId
            }], { session });

            // Update received qty in PO
            item.receivedQuantity = item.quantity;
        }

        po.status = 'Received';
        await po.save({ session });

        await session.commitTransaction();
        res.json(po);
    } catch (err) {
        await session.abortTransaction();
        res.status(500).json({ message: err.message });
    } finally {
        session.endSession();
    }
});

module.exports = router;
