/**
 * Central error handling middleware.
 * Express requires 4 parameters (err, req, res, next) to recognize it as an error handler.
 */
const errorHandler = (err, req, res, next) => {
    console.error(`[ERROR] ${err.stack || err.message}`);

    // Mongoose validation errors
    if (err.name === 'ValidationError') {
        const messages = Object.values(err.errors).map((e) => e.message);
        return res.status(400).json({ success: false, error: 'Validation Error', details: messages });
    }

    // Mongoose duplicate key (event_hash collision)
    if (err.code === 11000) {
        return res.status(409).json({ success: false, error: 'Duplicate event detected (idempotent skip)' });
    }

    // Generic server error
    res.status(err.status || 500).json({
        success: false,
        error: err.message || 'Internal Server Error',
    });
};

module.exports = { errorHandler };
