const express = require('express');
const router = express.Router();
const historyController = require('../controllers/history.controller');
const { authenticateToken } = require('../middleware/auth.middleware');

// All routes require authentication
router.use(authenticateToken);

// POST /history - Record post view
router.post('/', historyController.recordView);

// GET /history - Get user's view history
router.get('/', historyController.getHistory);

// DELETE /history/:postId - Remove specific entry
router.delete('/:postId', historyController.deleteHistoryEntry);

// DELETE /history - Clear all history
router.delete('/', historyController.clearHistory);

module.exports = router;
