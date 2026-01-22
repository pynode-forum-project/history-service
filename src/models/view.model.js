const { mongoose } = require('./db');
const { v4: uuidv4 } = require('uuid');

const { Schema } = mongoose;

const ViewSchema = new Schema(
  {
    viewId: { type: String, required: true, unique: true },
    userId: { type: String },
    postId: { type: String, required: true },
    viewDate: { type: Date, required: true }
  },
  { timestamps: false }
);

const View = mongoose.models.View || mongoose.model('View', ViewSchema);

async function createViewRecord({ viewId, userId, postId, viewDate }) {
  const id = viewId || uuidv4();
  const doc = await View.create({ viewId: id, userId, postId, viewDate });
  return doc.toObject();
}

async function countViewsByPost(postId) {
  return View.countDocuments({ postId });
}

module.exports = { createViewRecord, countViewsByPost };
