const { mongoose } = require('./db');
const { v4: uuidv4 } = require('uuid');

const { Schema } = mongoose;

const HistorySchema = new Schema(
  {
    historyId: { type: String, required: true, unique: true },
    userId: { type: String, required: true },
    postId: { type: String, required: true },
    viewDate: { type: Date, required: true }
  },
  { timestamps: false }
);

// Unique compound index for duplicate-detection (userId + postId)
HistorySchema.index({ userId: 1, postId: 1 }, { unique: true });

const History = mongoose.models.History || mongoose.model('History', HistorySchema);

async function findByUserPost(userId, postId) {
  return History.findOne({ userId, postId }).lean();
}

async function createRecord({ historyId, userId, postId, viewDate }) {
  const doc = await History.create({ historyId, userId, postId, viewDate });
  return doc.toObject();
}

async function updateViewDate(historyId, viewDate) {
  const doc = await History.findOneAndUpdate({ historyId }, { viewDate }, { new: true }).lean();
  return doc;
}

async function listRecords({ userId, postId, limit = 50, offset = 0 }) {
  const filter = {};
  if (userId) filter.userId = userId;
  if (postId) filter.postId = postId;

  const rows = await History.find(filter)
    .sort({ viewDate: -1 })
    .limit(Number(limit))
    .skip(Number(offset))
    .lean();
  return rows;
}

/**
 * Atomically upsert or update a history record
 * This method uses MongoDB's findOneAndUpdate with upsert to avoid race conditions
 * @param {string} userId - User ID
 * @param {string} postId - Post ID
 * @param {Date} viewDate - View date
 * @returns {Promise<{record: Object, isNew: boolean}>} - Record and whether it was newly created
 */
async function upsertOrUpdate(userId, postId, viewDate) {
  const newHistoryId = uuidv4();
  
  // Use findOneAndUpdate with upsert for atomic operation
  // $setOnInsert: only set these fields when inserting (creating new record)
  // $set: always update viewDate
  const doc = await History.findOneAndUpdate(
    { userId, postId },
    { 
      $setOnInsert: { 
        historyId: newHistoryId,
        userId,
        postId
      },
      $set: { 
        viewDate 
      }
    },
    { 
      upsert: true, 
      new: true,
      runValidators: true
    }
  ).lean();
  
  // Check if this is a new record by comparing historyId
  // If the returned historyId matches the one we generated, it's a new record
  const isNew = doc.historyId === newHistoryId;
  
  return { record: doc, isNew };
}

module.exports = { findByUserPost, createRecord, updateViewDate, listRecords, upsertOrUpdate };
