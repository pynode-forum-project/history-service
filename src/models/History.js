const mongoose = require('mongoose');

const historySchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      required: true,
      index: true
    },
    postId: {
      type: String,
      required: true
    },
    firstViewedAt: {
      type: Date,
      required: true,
      default: Date.now,
      immutable: true
    },
    lastViewedAt: {
      type: Date,
      required: true,
      default: Date.now,
      index: true
    },
    viewCount: {
      type: Number,
      required: true,
      default: 1,
      min: 1
    }
  },
  {
    timestamps: false
  }
);

// Compound unique index for (userId, postId)
historySchema.index({ userId: 1, postId: 1 }, { unique: true });

// Query optimization index: userId with lastViewedAt descending
historySchema.index({ userId: 1, lastViewedAt: -1 });

module.exports = mongoose.model('History', historySchema);
