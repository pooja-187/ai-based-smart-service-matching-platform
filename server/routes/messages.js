const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/authMiddleware');
const messageController = require('../controllers/messageController');

router.get('/threads', authenticateToken, messageController.getThreads);
router.post('/', authenticateToken, messageController.sendMessage);
router.get('/:requestId', authenticateToken, messageController.getMessages);

module.exports = router;
