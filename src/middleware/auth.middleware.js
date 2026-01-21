const jwt = require('jsonwebtoken');

/**
 * Middleware to validate JWT token from Authorization header
 * Extracts userId and userType from token payload
 */
const authenticateToken = (req, res, next) => {
  try {
    // Extract token from Authorization header
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // "Bearer TOKEN"

    if (!token) {
      return res.status(401).json({
        success: false,
        error: {
          message: 'Access token required',
          statusCode: 401,
          timestamp: new Date().toISOString()
        }
      });
    }

    // Verify token
    const secret = process.env.JWT_SECRET || 'your-secret-key';
    const decoded = jwt.verify(token, secret);

    // Attach user info to request object
    req.user = {
      userId: decoded.userId || decoded.sub,
      userType: decoded.userType || decoded.type,
      email: decoded.email
    };

    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        error: {
          message: 'Token expired',
          statusCode: 401,
          timestamp: new Date().toISOString()
        }
      });
    }

    return res.status(403).json({
      success: false,
      error: {
        message: 'Invalid token',
        statusCode: 403,
        timestamp: new Date().toISOString()
      }
    });
  }
};

module.exports = {
  authenticateToken
};
