const History = require('../models/History');
const postService = require('../services/post.service');

/**
 * POST /history
 * Record that user viewed a post
 * Body: { postId: string }
 */
const recordView = async (req, res, next) => {
  try {
    const { postId } = req.body;
    const userId = req.user.userId;
    const authToken = req.headers['authorization'].split(' ')[1];

    // Validate postId
    if (!postId || typeof postId !== 'string') {
      return res.status(400).json({
        success: false,
        error: {
          message: 'postId is required and must be a string',
          statusCode: 400,
          timestamp: new Date().toISOString()
        }
      });
    }

    // Verify post exists and is published
    const postVerification = await postService.verifyPostPublished(postId, authToken);

    if (!postVerification.exists) {
      return res.status(404).json({
        success: false,
        error: {
          message: 'Post not found',
          statusCode: 404,
          timestamp: new Date().toISOString()
        }
      });
    }

    if (!postVerification.published) {
      return res.status(403).json({
        success: false,
        error: {
          message: 'Cannot record history for non-published posts',
          statusCode: 403,
          timestamp: new Date().toISOString()
        }
      });
    }

    // Upsert history: update if exists, create if not
    const history = await History.findOneAndUpdate(
      { userId, postId },
      {
        userId,
        postId,
        lastViewedAt: new Date(),
        $inc: { viewCount: 1 }
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    ).select('-_id -__v');

    res.status(200).json({
      success: true,
      data: history,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /history
 * Get user's view history with published posts only
 * Query params: page (default: 1), limit (default: 10)
 */
const getHistory = async (req, res, next) => {
  try {
    const userId = req.user.userId;
    const authToken = req.headers['authorization'].split(' ')[1];
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;

    // Validate pagination
    if (page < 1 || limit < 1) {
      return res.status(400).json({
        success: false,
        error: {
          message: 'Page and limit must be positive integers',
          statusCode: 400,
          timestamp: new Date().toISOString()
        }
      });
    }

    const skip = (page - 1) * limit;

    // Get total count for user's history
    const total = await History.countDocuments({ userId });

    // Fetch history sorted by lastViewedAt descending
    const historyEntries = await History.find({ userId })
      .sort({ lastViewedAt: -1 })
      .skip(skip)
      .limit(limit)
      .select('-_id -__v')
      .lean();

    // Verify each post is still published and fetch post details
    const enrichedHistory = [];
    for (const entry of historyEntries) {
      try {
        const postVerification = await postService.verifyPostPublished(entry.postId, authToken);

        // Only include posts that still exist and are published
        if (postVerification.exists && postVerification.published) {
          enrichedHistory.push({
            ...entry,
            post: postVerification.post
          });
        }
      } catch (error) {
        // Skip posts if service is unavailable, but continue processing other entries
        console.warn(`Failed to verify post ${entry.postId}: ${error.message}`);
      }
    }

    const totalPages = Math.ceil(total / limit);

    res.status(200).json({
      success: true,
      data: {
        history: enrichedHistory,
        pagination: {
          page,
          limit,
          total,
          totalPages,
          hasNextPage: page < totalPages,
          hasPrevPage: page > 1
        }
      },
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /history/:postId
 * Remove specific entry from history
 */
const deleteHistoryEntry = async (req, res, next) => {
  try {
    const { postId } = req.params;
    const userId = req.user.userId;

    // Validate postId
    if (!postId || typeof postId !== 'string') {
      return res.status(400).json({
        success: false,
        error: {
          message: 'postId is required and must be a string',
          statusCode: 400,
          timestamp: new Date().toISOString()
        }
      });
    }

    // Delete the history entry
    const result = await History.findOneAndDelete({ userId, postId });

    if (!result) {
      return res.status(404).json({
        success: false,
        error: {
          message: 'History entry not found',
          statusCode: 404,
          timestamp: new Date().toISOString()
        }
      });
    }

    res.status(200).json({
      success: true,
      data: {
        message: 'History entry deleted successfully',
        deletedEntry: result
      },
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /history
 * Clear all history for current user
 */
const clearHistory = async (req, res, next) => {
  try {
    const userId = req.user.userId;

    // Delete all history entries for this user
    const result = await History.deleteMany({ userId });

    res.status(200).json({
      success: true,
      data: {
        message: 'All history entries deleted successfully',
        deletedCount: result.deletedCount
      },
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  recordView,
  getHistory,
  deleteHistoryEntry,
  clearHistory
};
