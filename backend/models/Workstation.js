const mongoose = require('mongoose');

/**
 * Workstation Model
 * Represents a physical workstation in the factory monitored by AI cameras.
 */
const workstationSchema = new mongoose.Schema(
    {
        station_id: {
            type: String,
            required: [true, 'station_id is required'],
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

module.exports = mongoose.model('Workstation', workstationSchema);
