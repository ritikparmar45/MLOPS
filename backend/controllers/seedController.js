const Worker = require('../models/Worker');
const Workstation = require('../models/Workstation');
const Event = require('../models/Event');
const { generateEventHash } = require('../utils/hash');
const WORKERS = [
    { worker_id: 'W1', name: 'Alice Johnson' },
    { worker_id: 'W2', name: 'Bob Martinez' },
    { worker_id: 'W3', name: 'Carol Singh' },
    { worker_id: 'W4', name: 'David Chen' },
    { worker_id: 'W5', name: 'Eva Patel' },
    { worker_id: 'W6', name: 'Frank Okafor' },
];
const WORKSTATIONS = [
    { station_id: 'S1', name: 'Assembly Line A' },
    { station_id: 'S2', name: 'Assembly Line B' },
    { station_id: 'S3', name: 'Quality Control' },
    { station_id: 'S4', name: 'Packaging Unit' },
    { station_id: 'S5', name: 'Welding Bay' },
    { station_id: 'S6', name: 'Inspection Desk' },
];
const generateWorkerEvents = (worker_id, workstation_id, shiftStart, productivityFactor = 0.75) => {
    const events = [];
    const MS_PER_MIN = 60 * 1000;
    const SHIFT_MINS = 480; // 8 hours
    let cursor = new Date(shiftStart);
    const shiftEnd = new Date(shiftStart.getTime() + SHIFT_MINS * MS_PER_MIN);
    while (cursor < shiftEnd) {
        const isWorking = Math.random() < productivityFactor;
        const event_type = isWorking ? 'working' : 'idle';
        const durationMins = isWorking
            ? 15 + Math.floor(Math.random() * 30) // 15–45 min working
            : 5 + Math.floor(Math.random() * 15);  // 5–20 min idle
        const timestamp = new Date(cursor);
        const confidence = parseFloat((0.75 + Math.random() * 0.24).toFixed(2));
        const event_hash = generateEventHash(timestamp.toISOString(), worker_id, workstation_id, event_type);
        events.push({ timestamp, worker_id, workstation_id, event_type, confidence, count: 0, event_hash });
        if (isWorking && durationMins > 20) {
            const countTs = new Date(cursor.getTime() + 10 * MS_PER_MIN);
            const countHash = generateEventHash(countTs.toISOString(), worker_id, workstation_id, 'product_count');
            const units = 2 + Math.floor(Math.random() * 6); // 2–7 units
            events.push({
                timestamp: countTs,
                worker_id,
                workstation_id,
                event_type: 'product_count',
                confidence: parseFloat((0.85 + Math.random() * 0.14).toFixed(2)),
                count: units,
                event_hash: countHash,
            });
        }
        cursor = new Date(cursor.getTime() + durationMins * MS_PER_MIN);
    }
    return events;
};
const seedDatabase = async (req, res, next) => {
    try {
        await Promise.all([Worker.deleteMany({}), Workstation.deleteMany({}), Event.deleteMany({})]);
        await Worker.insertMany(WORKERS);
        await Workstation.insertMany(WORKSTATIONS);
        const allEvents = [];
        const SHIFT_1_START = new Date('2026-01-15T08:00:00Z');
        const SHIFT_2_START = new Date('2026-01-15T16:00:00Z');
        const productivityFactors = [0.85, 0.70, 0.90, 0.60, 0.78, 0.65];
        for (let i = 0; i < WORKERS.length; i++) {
            const worker_id = WORKERS[i].worker_id;
            const primary_station = WORKSTATIONS[i].station_id;
            const secondary_station = WORKSTATIONS[(i + 3) % 6].station_id;
            allEvents.push(...generateWorkerEvents(worker_id, primary_station, SHIFT_1_START, productivityFactors[i]));
            allEvents.push(...generateWorkerEvents(worker_id, secondary_station, SHIFT_2_START, productivityFactors[(i + 2) % 6]));
        }
        const inserted = await Event.insertMany(allEvents, { ordered: false }).catch((err) => {
            if (err.code === 11000 || err.name === 'BulkWriteError') {
                return { insertedCount: err.result?.nInserted || 0 };
            }
            throw err;
        });
        return res.status(201).json({
            success: true,
            message: 'Database seeded successfully.',
            workers: WORKERS.length,
            workstations: WORKSTATIONS.length,
            events_inserted: allEvents.length,
        });
    } catch (err) {
        next(err);
    }
};
module.exports = { seedDatabase };
