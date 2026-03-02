const mongoose = require('mongoose');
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
