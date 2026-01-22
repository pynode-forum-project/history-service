const { v4: uuidv4 } = require('uuid');
const historyModel = require('../models/history.model');

async function addHistory(req, res) {
  try {
    const { userId, postId } = req.body || {};
    if (!userId || !postId) {
      return res.status(400).json({ error: 'userId and postId are required' });
    }

    const now = new Date();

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

module.exports = { addHistory, listHistory };
