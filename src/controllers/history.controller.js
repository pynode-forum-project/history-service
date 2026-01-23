const historyModel = require('../models/history.model');

async function addHistory(req, res) {
  try {
    const { userId, postId } = req.body || {};
    if (!userId || !postId) {
      return res.status(400).json({ error: 'userId and postId are required' });
    }

    const now = new Date();

    // Use atomic upsert operation to avoid race conditions
    // This ensures thread-safe creation/update of history records
    const result = await historyModel.upsertOrUpdate(userId, postId, now);
    
    // Return 201 for new records, 200 for updated records
    return res.status(result.isNew ? 201 : 200).json(result.record);
    
  } catch (err) {
    console.error('addHistory error', err);
    
    // Handle MongoDB unique index conflicts (shouldn't happen with upsert, but as a safety net)
    if (err.code === 11000 || err.name === 'MongoServerError') {
      return res.status(409).json({ 
        error: 'History record conflict occurred. Please retry the request.' 
      });
    }
    
    // Handle validation errors
    if (err.name === 'ValidationError') {
      return res.status(400).json({ 
        error: 'Invalid input data',
        details: err.message 
      });
    }
    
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
