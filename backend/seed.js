const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const Tenant = require('./models/Tenant');
const User = require('./models/User');
const Product = require('./models/Product');
const Variant = require('./models/Variant');
const Supplier = require('./models/Supplier');
const PurchaseOrder = require('./models/PurchaseOrder');
const StockMovement = require('./models/StockMovement');
const Order = require('./models/Order');

const connectDB = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/inventory_saas');
        console.log('MongoDB Connected');
    } catch (err) {
        console.error('MongoDB Connection Error:', err);
        process.exit(1);
    }
};

const seedData = async () => {
    await connectDB();

    console.log('Clearing old data...');
    await Tenant.deleteMany({});
    await User.deleteMany({});
    await Product.deleteMany({});
    await Variant.deleteMany({});
    await Supplier.deleteMany({});
    await PurchaseOrder.deleteMany({});
    await StockMovement.deleteMany({});
    await Order.deleteMany({});

    console.log('Creating Tenants...');
    const tenantA = await Tenant.create({ name: 'TechStore Inc.' });
    const tenantB = await Tenant.create({ name: 'FashionHub Ltd.' });

    console.log('Creating Users...');
    const hash = await bcrypt.hash('password123', 10);

    // Tenant A Users
    await User.create([
        { name: 'Alice Owner', email: 'alice@techstore.com', password: hash, role: 'Owner', tenantId: tenantA._id },
        { name: 'Bob Manager', email: 'bob@techstore.com', password: hash, role: 'Manager', tenantId: tenantA._id },
        { name: 'Charlie Staff', email: 'charlie@techstore.com', password: hash, role: 'Staff', tenantId: tenantA._id }
    ]);

    // Tenant B Users
    await User.create([
        { name: 'Dave Owner', email: 'dave@fashionhub.com', password: hash, role: 'Owner', tenantId: tenantB._id },
        { name: 'Eve Staff', email: 'eve@fashionhub.com', password: hash, role: 'Staff', tenantId: tenantB._id }
    ]);

    console.log('Creating Suppliers...');
    const supplierA = await Supplier.create({ name: 'Gadget Supply Co.', tenantId: tenantA._id });
    const supplierB = await Supplier.create({ name: 'Fabric World', tenantId: tenantB._id });

    console.log('Creating Inventory...');

    // Tenant A Product (Laptop)
    const productA = await Product.create({
        name: 'Pro Laptop',
        description: 'High performance laptop',
        category: 'Electronics',
        supplierId: supplierA._id,
        tenantId: tenantA._id
    });

    const variantA1 = await Variant.create({
        productId: productA._id,
        sku: 'LAP-PRO-16-SLV',
        name: 'Pro Laptop 16" Silver',
        costPrice: 1200,
        sellingPrice: 1500,
        stock: 50,
        tenantId: tenantA._id
    });

    // Initial Stock Movement
    await StockMovement.create({
        variantId: variantA1._id,
        productId: productA._id,
        quantity: 50,
        type: 'ADJUSTMENT',
        reason: 'Initial Seed',
        tenantId: tenantA._id
    });

    // Tenant B Product (T-Shirt)
    const productB = await Product.create({
        name: 'Classic Tee',
        description: 'Cotton T-Shirt',
        category: 'Apparel',
        supplierId: supplierB._id,
        tenantId: tenantB._id
    });

    const variantB1 = await Variant.create({
        productId: productB._id,
        sku: 'TEE-BLK-L',
        name: 'Classic Tee Black L',
        costPrice: 5,
        sellingPrice: 20,
        stock: 100,
        tenantId: tenantB._id
    });

    await StockMovement.create({
        variantId: variantB1._id,
        productId: productB._id,
        quantity: 100,
        type: 'ADJUSTMENT',
        reason: 'Initial Seed',
        tenantId: tenantB._id
    });

    console.log('Seeding Complete!');
    process.exit();
};

seedData();
