const express = require('express');
const router = express.Router();
const Variant = require('../models/Variant');
const PurchaseOrder = require('../models/PurchaseOrder');
const StockMovement = require('../models/StockMovement');
const mongoose = require('mongoose');

// Middleware to ensure tenant
const auth = require('../middleware/auth');

router.use(auth); // Protect all routes

router.get('/stats', async (req, res) => {
    try {
        const tenantId = req.user.tenantId;

        // 1. Total Inventory Value
        const variants = await Variant.find({ tenantId });
        const totalValue = variants.reduce((sum, v) => sum + (v.stock * v.costPrice), 0);

        // 2. Low Stock Alerts (Smart)
        // Find items below threshold
        const lowStockCandidates = await Variant.find({
            tenantId,
            $expr: { $lte: ["$stock", "$lowStockThreshold"] }
        }).populate('productId', 'name');

        const lowStockAlerts = [];

        for (const variant of lowStockCandidates) {
            // Check pending POs
            const pendingPOs = await PurchaseOrder.find({
                tenantId,
                status: 'Confirmed', // Confirmed but not Received
                'items.variantId': variant._id
            });

            const pendingQuantity = pendingPOs.reduce((sum, po) => {
                const item = po.items.find(i => i.variantId.equals(variant._id));
                return sum + (item ? item.quantity - item.receivedQuantity : 0);
            }, 0);

            // Smart Check
            if ((variant.stock + pendingQuantity) <= variant.lowStockThreshold) {
                lowStockAlerts.push({
                    id: variant._id,
                    name: `${variant.productId?.name || 'Unknown'} - ${variant.name}`,
                    stock: variant.stock,
                    threshold: variant.lowStockThreshold,
                    pending: pendingQuantity
                });
            }
        }

        // 3. Top 5 Sellers (30 Days)
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

        const topSellers = await StockMovement.aggregate([
            {
                $match: {
                    tenantId: new mongoose.Types.ObjectId(tenantId),
                    type: 'SALE',
                    createdAt: { $gte: thirtyDaysAgo }
                }
            },
            { $group: { _id: "$variantId", totalSold: { $sum: "$quantity" } } },
            { $sort: { totalSold: -1 } },
            { $limit: 5 },
            { $lookup: { from: 'variants', localField: '_id', foreignField: '_id', as: 'variant' } },
            { $unwind: "$variant" },
            { $lookup: { from: 'products', localField: 'variant.productId', foreignField: '_id', as: 'product' } },
            { $unwind: "$product" },
            {
                $project: {
                    name: { $concat: ["$product.name", " - ", "$variant.name"] },
                    sold: "$totalSold"
                }
            }
        ]);

        // 4. Stock Movement Graph (7 Days)
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

        const movements = await StockMovement.aggregate([
            {
                $match: {
                    tenantId: new mongoose.Types.ObjectId(tenantId),
                    createdAt: { $gte: sevenDaysAgo }
                }
            },
            {
                $group: {
                    _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
                    inbound: { $sum: { $cond: [{ $in: ["$type", ["PURCHASE", "RETURN"]] }, "$quantity", 0] } },
                    outbound: { $sum: { $cond: [{ $in: ["$type", ["SALE"]] }, "$quantity", 0] } }
                }
            },
            { $sort: { _id: 1 } }
        ]);

        res.json({
            totalValue,
            lowStockAlerts,
            topSellers,
            movements
        });

    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server Error' });
    }
});

module.exports = router;
