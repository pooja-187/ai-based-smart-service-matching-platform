const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const { authenticateToken, requireRole } = require('../middleware/authMiddleware');

// All admin routes require authentication AND ADMIN role
router.use(authenticateToken);
router.use(requireRole('ADMIN'));

// GET /api/admin/pending-helpers — list all helpers with their OCR result
router.get('/pending-helpers', async (req, res) => {
    try {
        const helpers = await prisma.helperProfile.findMany({
            where: { verificationStatus: 'PENDING' },
            include: {
                user: {
                    select: { id: true, name: true, email: true, phone: true, createdAt: true }
                }
            },
            orderBy: { createdAt: 'desc' }
        });
        res.json({ helpers });
    } catch (err) {
        console.error('Admin pending-helpers error:', err);
        res.status(500).json({ message: 'Failed to fetch pending helpers.' });
    }
});

// GET /api/admin/all-helpers — all helpers regardless of status
router.get('/all-helpers', async (req, res) => {
    try {
        const helpers = await prisma.helperProfile.findMany({
            include: {
                user: {
                    select: { id: true, name: true, email: true, phone: true, createdAt: true }
                }
            },
            orderBy: { createdAt: 'desc' }
        });
        res.json({ helpers });
    } catch (err) {
        console.error('Admin all-helpers error:', err);
        res.status(500).json({ message: 'Failed to fetch helpers.' });
    }
});

// POST /api/admin/approve/:userId
router.post('/approve/:userId', async (req, res) => {
    const userId = parseInt(req.params.userId);
    try {
        const profile = await prisma.helperProfile.update({
            where: { userId },
            data: { verificationStatus: 'APPROVED', isAvailable: true }
        });
        console.log(`[ADMIN] Helper userId=${userId} APPROVED by admin ${req.user.email}`);
        res.json({ message: 'Helper approved successfully.', profile });
    } catch (err) {
        console.error('Admin approve error:', err);
        res.status(500).json({ message: 'Failed to approve helper.' });
    }
});

// POST /api/admin/reject/:userId
router.post('/reject/:userId', async (req, res) => {
    const userId = parseInt(req.params.userId);
    const { reason } = req.body;
    try {
        const profile = await prisma.helperProfile.update({
            where: { userId },
            data: { verificationStatus: 'REJECTED', isAvailable: false }
        });
        console.log(`[ADMIN] Helper userId=${userId} REJECTED by admin ${req.user.email}. Reason: ${reason || 'None given'}`);
        res.json({ message: 'Helper rejected.', profile });
    } catch (err) {
        console.error('Admin reject error:', err);
        res.status(500).json({ message: 'Failed to reject helper.' });
    }
});

module.exports = router;
