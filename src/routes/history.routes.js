const express = require('express');

const router = express.Router();
const { addHistory, listHistory } = require('../controllers/history.controller');

// Health endpoint mounted under /history -> responds to /history/health
router.get('/health', (req, res) => {
	res.json({ status: 'healthy', service: 'history-service', path: '/history/health', timestamp: new Date().toISOString() });
});

router.post('/', addHistory);
router.get('/', listHistory);

module.exports = router;
