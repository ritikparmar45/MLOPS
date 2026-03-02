const mongoose = require('mongoose');

/**
 * Event Model
 * Represents a single AI camera detection event from the factory floor.
 *
 * Deduplication:
 *   event_hash is a SHA-256 of (timestamp + worker_id + workstation_id + event_type).
 *   This prevents duplicate ingestion even if the camera sends the same event twice
 *   (e.g., due to network retries).
 *
 * Out-of-order Timestamps:
 *   Events are stored with their original timestamp (not insertion time).
 *   The metrics service always sorts events by timestamp before computing durations,
 *   so out-of-order arrival does not affect accuracy.
 *
 * Model Drift Detection Concept:
 *   - Track `confidence` distribution over time per worker/station.
 *   - If average confidence drops below a threshold (e.g., 0.70) over a rolling window,
 *     flag as potential model drift.
 *   - Alert operations team to review camera footage and trigger retraining pipeline.
 *
 * Retraining Trigger Concept:
 *   - Monitor confidence scores and prediction error rates via a separate analytics pipeline.
 *   - When drift is detected (confidence < threshold OR error rate > X%), snapshot current
 *     event data, label anomalies, and queue a retraining job in the MLOps pipeline.
 */
const eventSchema = new mongoose.Schema(
    {
        timestamp: {
            type: Date,
            required: [true, 'timestamp is required'],
            index: true,
        },
        worker_id: {
            type: String,
            required: [true, 'worker_id is required'],
            index: true,
        },
        workstation_id: {
            type: String,
            required: [true, 'workstation_id is required'],
            index: true,
        },
        event_type: {
            type: String,
            enum: {
                values: ['working', 'idle', 'absent', 'product_count'],
                message: 'event_type must be one of: working, idle, absent, product_count',
            },
            required: [true, 'event_type is required'],
        },
        confidence: {
            type: Number,
            min: [0, 'confidence must be >= 0'],
            max: [1, 'confidence must be <= 1'],
            required: [true, 'confidence is required'],
        },
        count: {
            type: Number,
            default: 0,
            min: 0,
        },
        event_hash: {
            type: String,
            unique: true,
            required: true,
        },
    },
    { timestamps: true }
);

// Compound index for efficient per-worker time-range queries
eventSchema.index({ worker_id: 1, timestamp: 1 });
// Compound index for per-station queries
eventSchema.index({ workstation_id: 1, timestamp: 1 });

module.exports = mongoose.model('Event', eventSchema);
