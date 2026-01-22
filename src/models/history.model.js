const { mongoose } = require('./db');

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

module.exports = { findByUserPost, createRecord, updateViewDate, listRecords };
