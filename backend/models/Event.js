const mongoose = require('mongoose');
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
eventSchema.index({ worker_id: 1, timestamp: 1 });
eventSchema.index({ workstation_id: 1, timestamp: 1 });
module.exports = mongoose.model('Event', eventSchema);
