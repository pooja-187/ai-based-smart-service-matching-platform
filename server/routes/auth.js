const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { authenticateToken } = require('../middleware/authMiddleware');
const upload = require('../utils/upload');

// Public routes
router.post('/register', authController.registerRequester);

// Helper single-step registration (with documents)
router.post('/register-helper', upload.fields([
    { name: 'idDocument', maxCount: 1 },
    { name: 'selfie', maxCount: 1 },
    { name: 'certificate', maxCount: 1 }
]), authController.registerHelper);


// Helper submitting documents after standard registration
router.post('/submit-helper-profile', authenticateToken, upload.fields([
    { name: 'idDocument', maxCount: 1 },
    { name: 'selfie', maxCount: 1 },
    { name: 'certificate', maxCount: 1 }
]), authController.submitHelperProfile);
router.post('/login', authController.login);

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

// Example protected route for verifying token
router.get('/me', authenticateToken, async (req, res) => {
    try {
        const user = await prisma.user.findUnique({
            where: { id: req.user.id },
            include: { helperProfile: true }
        });
        if (!user) return res.status(404).json({ message: "User not found" });
        res.json({ message: "Authenticated successfully", user });
    } catch (err) {
        res.status(500).json({ message: 'Error retrieving user.' });
    }
});

// Advanced Identity Verification Route
router.post('/verify-identity', upload.fields([
    { name: 'idDocument', maxCount: 1 },
    { name: 'selfie', maxCount: 1 }
]), authController.verifyIdentity);

module.exports = router;
