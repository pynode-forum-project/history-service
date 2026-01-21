const axios = require('axios');

const POST_SERVICE_URL = process.env.POST_SERVICE_URL || 'http://localhost:5002';
const TIMEOUT = 5000; // 5 seconds

/**
 * Verify if a post exists and is published
 * @param {string} postId - The post ID to verify
 * @param {string} authToken - JWT token for authentication
 * @returns {Promise<{exists: boolean, published: boolean, post?: Object}>}
 */
const verifyPostPublished = async (postId, authToken) => {
  try {
    const response = await axios.get(`${POST_SERVICE_URL}/${postId}`, {
      headers: {
        'Authorization': `Bearer ${authToken}`
      },
      timeout: TIMEOUT
    });

    const post = response.data?.data;

    // Check if post exists and has published status
    if (!post) {
      return {
        exists: false,
        published: false,
        post: null
      };
    }

    // Check if post status is 'published'
    const isPublished = post.status === 'published';

    return {
      exists: true,
      published: isPublished,
      post: post
    };
  } catch (error) {
    // Handle service unavailability or errors
    if (error.response?.status === 404) {
      return {
        exists: false,
        published: false,
        post: null
      };
    }

    // For other errors (5xx, timeout, network), throw to be handled by controller
    const errorMessage = error.response?.data?.error?.message || error.message;
    const err = new Error(`Post service error: ${errorMessage}`);
    err.statusCode = 503;
    throw err;
  }
};

module.exports = {
  verifyPostPublished
};
