const errorHandler = (err, req, res, next) => {
    console.error(`[ERROR] ${err.stack || err.message}`);
    if (err.name === 'ValidationError') {
        const messages = Object.values(err.errors).map((e) => e.message);
        return res.status(400).json({ success: false, error: 'Validation Error', details: messages });
    }
    if (err.code === 11000) {
        return res.status(409).json({ success: false, error: 'Duplicate event detected (idempotent skip)' });
    }
    res.status(err.status || 500).json({
        success: false,
        error: err.message || 'Internal Server Error',
    });
};
module.exports = { errorHandler };
