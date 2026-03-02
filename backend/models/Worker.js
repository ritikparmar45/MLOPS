const mongoose = require('mongoose');

/**
 * Worker Model
 * Represents a factory worker whose activity is tracked by CCTV cameras.
 *
 * Model Versioning Strategy:
 *   - Add a `schema_version` field (Number, default: 1) to each document.
 *   - On model updates, increment version and write migration scripts.
 *   - Use MongoDB Atlas Data API or mongoose middleware to transform
 *     old documents at read time (lazy migration) or run batch upgrades.
 */
const workerSchema = new mongoose.Schema(
    {
        worker_id: {
            type: String,
            required: [true, 'worker_id is required'],
            unique: true,
            trim: true,
        },
        name: {
            type: String,
            required: [true, 'name is required'],
            trim: true,
        },
    },
    { timestamps: true }
);

module.exports = mongoose.model('Worker', workerSchema);
