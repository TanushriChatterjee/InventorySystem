const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const Order = require('../models/Order');
const Variant = require('../models/Variant');
const StockMovement = require('../models/StockMovement');
const auth = require('../middleware/auth');

router.use(auth);

// Get Orders
router.get('/', async (req, res) => {
    try {
        const orders = await Order.find({ tenantId: req.user.tenantId })
            .populate('items.variantId', 'name sku')
            .sort({ createdAt: -1 });
        res.json(orders);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Create Order (High concurrency atomic check)
router.post('/', async (req, res) => {
    const { items, customerName } = req.body; // items: [{ variantId, quantity }]
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        let totalAmount = 0;
        const processedItems = [];

        for (const item of items) {
            // CRITICAL: Atomic Check-and-Decrement
            // This prevents race conditions where two users buy the last item.
            // Condition: stock >= requested quantity
            const variant = await Variant.findOneAndUpdate(
                {
                    _id: item.variantId,
                    tenantId: req.user.tenantId,
                    stock: { $gte: item.quantity }
                },
                { $inc: { stock: -item.quantity } },
                { new: true, session }
            );

            if (!variant) {
                throw new Error(`Insufficient stock or invalid item for Variant ID: ${item.variantId}`);
            }

            totalAmount += variant.sellingPrice * item.quantity;
            processedItems.push({
                variantId: variant._id,
                quantity: item.quantity,
                unitPrice: variant.sellingPrice
            });

            // Create movement record
            await StockMovement.create([{
                variantId: variant._id,
                productId: variant.productId,
                quantity: item.quantity,
                type: 'SALE',
                tenantId: req.user.tenantId,
                referenceId: 'TEMP_ORDER_ID' // Will update after order creation if needed or just use consistent ID
            }], { session });
        }

        // Create Order Record
        // Generate simple order number
        const orderNumber = `ORD-${Date.now()}`;
        const order = await Order.create([{
            orderNumber,
            customerName,
            items: processedItems,
            totalAmount,
            status: 'Completed',
            paymentStatus: 'Paid',
            tenantId: req.user.tenantId
        }], { session });

        await session.commitTransaction();

        // Notify socket (Simple emit)
        if (req.io) {
            req.io.to(req.user.tenantId).emit('stock_update', { type: 'SALE' });
        }

        res.json(order[0]);

    } catch (err) {
        await session.abortTransaction();
        console.error(err);
        res.status(400).json({ message: err.message });
    } finally {
        session.endSession();
    }
});

module.exports = router;
