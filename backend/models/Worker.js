const mongoose = require('mongoose');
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
