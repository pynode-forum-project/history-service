require('dotenv').config();
const express = require('express');
const bodyParser = require('express').json;
const historyRoutes = require('./src/routes/history.routes');
const { connectDB } = require('./src/models/db');

const app = express();
app.use(bodyParser());

// Mount routes under both /history and /api/history for gateway compatibility
app.use('/history', historyRoutes);
app.use('/api/history', historyRoutes);

// Health check at root so gateway or external checks can ping /health
app.get('/health', (req, res) => {
  res.json({ status: 'healthy', service: 'history-service', timestamp: new Date().toISOString() });
});
const PORT = process.env.PORT || 5003;

async function start() {
  try {
    await connectDB();
    app.listen(PORT, () => {
      console.log(`History service listening on port ${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start history service', err);
    process.exit(1);
  }
}

start();
