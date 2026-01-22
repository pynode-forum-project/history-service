const { v4: uuidv4 } = require('uuid');
const historyModel = require('../models/history.model');
const viewModel = require('../models/view.model');

async function addHistory(req, res) {
  try {
    const { userId, postId } = req.body || {};
    if (!userId || !postId) {
      return res.status(400).json({ error: 'userId and postId are required' });
    }

    const now = new Date();

    // Always record an individual view event (counts page refreshes as views)
    try {
      await viewModel.createViewRecord({ viewId: uuidv4(), userId, postId, viewDate: now });
    } catch (e) {
      // Non-fatal: log and continue
      console.warn('Failed to create view record:', e.message);
    }

    // Maintain a single history record per user-post to track last view time
    const existing = await historyModel.findByUserPost(userId, postId);
    if (existing) {
      const updated = await historyModel.updateViewDate(existing.historyId, now);
      return res.status(200).json(updated);
    }

    const record = {
      historyId: uuidv4(),
      userId,
      postId,
      viewDate: now
    };

    const created = await historyModel.createRecord(record);
    return res.status(201).json(created);
  } catch (err) {
    console.error('addHistory error', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

async function listHistory(req, res) {
  try {
    const { userId, postId, limit = 50, offset = 0 } = req.query;
    const rows = await historyModel.listRecords({ userId, postId, limit, offset });
    return res.status(200).json(rows);
  } catch (err) {
    console.error('listHistory error', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

async function getViewsCount(req, res) {
  try {
    const { postId } = req.query;
    if (!postId) {
      return res.status(400).json({ error: 'postId query parameter is required' });
    }

    const count = await viewModel.countViewsByPost(postId);
    return res.status(200).json({ postId, views: count });
  } catch (err) {
    console.error('getViewsCount error', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

module.exports = { addHistory, listHistory, getViewsCount };
