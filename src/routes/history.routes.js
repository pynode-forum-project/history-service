const express = require('express');

const router = express.Router();
const { addHistory, listHistory, getViewsCount } = require('../controllers/history.controller');

router.post('/', addHistory);
router.get('/', listHistory);

// Returns total view count for a given postId
router.get('/views/count', getViewsCount);

module.exports = router;
