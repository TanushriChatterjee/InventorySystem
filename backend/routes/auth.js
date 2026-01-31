const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Tenant = require('../models/Tenant');

// Login
router.post('/login', async (req, res) => {
    const { email, password } = req.body;
    try {
        const user = await User.findOne({ email }).populate('tenantId');
        if (!user) return res.status(400).json({ message: 'Invalid credentials' });

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) return res.status(400).json({ message: 'Invalid credentials' });

        const token = jwt.sign(
            { id: user._id, role: user.role, tenantId: user.tenantId._id },
            process.env.JWT_SECRET,
            { expiresIn: '1d' }
        );

        res.json({
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                tenant: user.tenantId
            }
        });
    } catch (err) {
        res.status(500).json({ message: 'Server error' });
    }
});

// Register (for testing)
router.post('/register', async (req, res) => {
    // Simplistic register: Creates a new tenant AND user
    const { establishmentName, name, email, password } = req.body;

    try {
        let user = await User.findOne({ email });
        if (user) return res.status(400).json({ message: 'User already exists' });

        const tenant = await Tenant.create({ name: establishmentName });

        const hashedPassword = await bcrypt.hash(password, 10);
        user = await User.create({
            name,
            email,
            password: hashedPassword,
            role: 'Owner',
            tenantId: tenant._id
        });

        // Update tenant owner
        tenant.ownerId = user._id;
        await tenant.save();

        const token = jwt.sign(
            { id: user._id, role: user.role, tenantId: user.tenantId._id },
            process.env.JWT_SECRET,
            { expiresIn: '1d' }
        );

        res.json({ token, user, tenant });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
});

module.exports = router;
