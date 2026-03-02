require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const { errorHandler } = require('./utils/errorHandler');

const eventRoutes = require('./routes/eventRoutes');
const metricsRoutes = require('./routes/metricsRoutes');
const seedRoutes = require('./routes/seedRoutes');

const app = express();

// ─── Middleware ───────────────────────────────────────────────────────────────
app.use(cors({ origin: '*' }));
app.use(express.json());

// ─── Routes ───────────────────────────────────────────────────────────────────
app.use('/api/events', eventRoutes);
app.use('/api/metrics', metricsRoutes);
app.use('/api/seed', seedRoutes);

// Health check
app.get('/api/health', (req, res) =>
    res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() })
);

// 404 handler
app.use((req, res) => {
    res.status(404).json({ success: false, error: `Route not found: ${req.originalUrl}` });
});

// Central error handler (must be last middleware)
app.use(errorHandler);

// ─── Start Server ─────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;

const start = async () => {
    await connectDB();
    app.listen(PORT, () => {
        console.log(`🚀 Backend running on http://localhost:${PORT}`);
    });
};

start();
