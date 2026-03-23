const express = require('express');
const router = express.Router();
const { authenticateToken, requireRole } = require('../middleware/authMiddleware');
const {
    createRequest,
    getMyRequests,
    getAvailableRequests,
    getRequestById,
    updateRequestStatus,
    acceptRequest,
    getHelperStats,
    getPollStatus,
} = require('../controllers/requestController');
const { getMatchingHelpers } = require('../controllers/matchController');

// ── Requester routes ──────────────────────────────
router.post('/', authenticateToken, requireRole('REQUESTER'), createRequest);
router.get('/mine', authenticateToken, requireRole('REQUESTER'), getMyRequests);
router.get('/poll-status', authenticateToken, requireRole('REQUESTER'), getPollStatus);
router.get('/matching-helpers', authenticateToken, requireRole('REQUESTER'), getMatchingHelpers);

// ── Helper routes ─────────────────────────────────
router.get('/available', authenticateToken, requireRole('HELPER'), getAvailableRequests);
router.get('/helper-stats', authenticateToken, requireRole('HELPER'), getHelperStats);
router.post('/:id/accept', authenticateToken, requireRole('HELPER'), acceptRequest);

// ── Shared routes ─────────────────────────────────
router.get('/:id', authenticateToken, getRequestById);
router.patch('/:id/status', authenticateToken, updateRequestStatus);

module.exports = router;
