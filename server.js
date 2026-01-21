require('dotenv').config();
const express = require('express');
const connectDB = require('./src/config/database');
const historyRoutes = require('./src/routes/history.routes');
const { errorHandler, notFoundHandler } = require('./src/middleware/error.middleware');

const app = express();
const PORT = process.env.PORT || 5003;

// Connect to MongoDB
connectDB();

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// CORS middleware
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');

  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }

  next();
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'History service is running',
    timestamp: new Date().toISOString(),
    service: 'history-service',
    version: '1.0.0'
  });
});

// Mount routes (no /history prefix here - gateway handles that)
app.use('/', historyRoutes);

// Error handling
app.use(notFoundHandler);
app.use(errorHandler);

// Start server
app.listen(PORT, () => {
  console.log(`
  ========================================
  History Service is running
  ========================================
  Port: ${PORT}
  Environment: ${process.env.NODE_ENV || 'development'}
  MongoDB: ${process.env.MONGODB_URI || 'mongodb://localhost:27017/forum_history'}
  Post Service: ${process.env.POST_SERVICE_URL || 'http://localhost:5002'}
  ========================================
  `);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully...');
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('\nSIGINT received, shutting down gracefully...');
  process.exit(0);
});

module.exports = app;
