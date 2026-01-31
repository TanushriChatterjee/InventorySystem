const express = require('express');
const router = express.Router();

const mongoose = require('mongoose');
const Product = require('../models/Product');
const Variant = require('../models/Variant');
const StockMovement = require('../models/StockMovement');
const auth = require('../middleware/auth');

router.use(auth);

// Get all products with their variants
router.get('/', async (req, res) => {
    try {
        const products = await Product.find({ tenantId: req.user.tenantId }).sort({ createdAt: -1 });

        // For each product, fetch variants (N+1 problem but fine for MVP/10k items with pagination - adding limiting could be good later)
        const productList = await Promise.all(products.map(async (p) => {
            const variants = await Variant.find({ productId: p._id, tenantId: req.user.tenantId });
            return {
                ...p.toObject(),
                variants
            };
        }));

        res.json(productList);
    } catch (err) {
        res.status(500).json({ message: 'Server Error' });
    }
});

// Create Product + Variant
router.post('/', async (req, res) => {
    const { name, category, description, variants } = req.body; // variants is array of { name, sku, costPrice, sellingPrice, stock }
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        const product = await Product.create([{
            name, category, description, tenantId: req.user.tenantId
        }], { session });

        const variantDocs = variants.map(v => ({
            productId: product[0]._id,
            tenantId: req.user.tenantId,
            name: v.name,
            sku: v.sku,
            costPrice: v.costPrice,
            sellingPrice: v.sellingPrice,
            stock: v.stock
        }));

        const createdVariants = await Variant.create(variantDocs, { session });

        // Initial Stock Movements
        const movements = createdVariants.map(v => ({
            variantId: v._id,
            productId: product[0]._id,
            tenantId: req.user.tenantId,
            quantity: v.stock,
            type: 'ADJUSTMENT',
            reason: 'Initial Stock'
        }));

        if (movements.length > 0) {
            await StockMovement.create(movements, { session });
        }

        await session.commitTransaction();
        res.json(product[0]);
    } catch (err) {
        await session.abortTransaction();
        res.status(500).json({ message: err.message });
    } finally {
        session.endSession();
    }
});

module.exports = router;
