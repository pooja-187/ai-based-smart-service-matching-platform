const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '../.env') });

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use((req, res, next) => {
    console.log(`${req.method} ${req.url}`);
    next();
});
app.use(cors());
app.use(express.json());

// Serve uploaded files statically
app.use('/public/uploads', express.static(path.join(__dirname, '../public/uploads')));

// Auth Routes (includes /register, /login, /verify-identity)
const authRoutes = require('../routes/auth');
app.use('/api/auth', authRoutes);

// Admin Routes (requires ADMIN JWT)
const adminRoutes = require('../routes/admin');
app.use('/api/admin', adminRoutes);

// Service Request Routes
const requestRoutes = require('../routes/requests');
app.use('/api/requests', requestRoutes);

// Message Routes
const messageRoutes = require('../routes/messages');
app.use('/api/messages', messageRoutes);

// Health check
app.get('/', (req, res) => {
    res.json({ message: 'Smart Community Matching Platform API is running' });
});

// Global error handler
app.use((err, req, res, next) => {
    console.error('Server Error:', err.stack);
    res.status(500).json({ message: 'Internal Server Error', error: err.message });
});

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});

// Trigger nodemon restart
