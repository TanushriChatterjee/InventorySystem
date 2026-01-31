require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);

// Middleware
app.use(cors());
app.use(helmet());
app.use(morgan('dev'));
app.use(express.json());

// Database Connect
mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/inventory_saas')
    .then(() => console.log('MongoDB Connected'))
    .catch(err => console.error(err));

// Socket.IO
const io = new Server(server, {
    cors: {
        origin: "*", // Allow all for dev
        methods: ["GET", "POST"]
    }
});

io.on('connection', (socket) => {
    console.log('User Connected:', socket.id);

    // Join tenant room for realtime updates
    socket.on('join_tenant', (tenantId) => {
        socket.join(tenantId);
        console.log(`User ${socket.id} joined tenant ${tenantId}`);
    });

    socket.on('disconnect', () => {
        console.log('User Disconnected', socket.id);
    });
});

// Make io available in routes
app.use((req, res, next) => {
    req.io = io;
    next();
});

// Routes (Stubs for now)
app.get('/', (req, res) => res.send('API Running'));

// Auth Routes (Inline for now or move to separate file)
const authRoutes = require('./routes/auth');
app.use('/api/auth', authRoutes);

// Protected Routes will go here
app.use('/api/dashboard', require('./routes/dashboard'));
app.use('/api/inventory', require('./routes/inventory'));
app.use('/api/orders', require('./routes/orders'));
app.use('/api/suppliers', require('./routes/suppliers'));

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
