const Event = require('../models/Event');
const { generateEventHash } = require('../utils/hash');
const { validateEventPayload } = require('../utils/validators');

/**
 * POST /api/events
 * Ingest a single AI camera event.
 * - Validates payload
 * - Generates deduplication hash
 * - Rejects duplicates with 409
 * - Handles out-of-order timestamps (stored with original timestamp)
 */
const ingestEvent = async (req, res, next) => {
    try {
        const errors = validateEventPayload(req.body);
        if (errors.length > 0) {
            return res.status(400).json({ success: false, errors });
        }

        const { timestamp, worker_id, workstation_id, event_type, confidence, count = 0 } = req.body;

        // Generate idempotency hash
        const event_hash = generateEventHash(timestamp, worker_id, workstation_id, event_type);

        // Check for duplicate before insert (faster than relying solely on unique index error)
        const existing = await Event.findOne({ event_hash });
        if (existing) {
            return res.status(409).json({
                success: false,
                error: 'Duplicate event: this event has already been recorded.',
                event_hash,
            });
        }

        const event = await Event.create({
            timestamp: new Date(timestamp),
            worker_id,
            workstation_id,
            event_type,
            confidence,
            count,
            event_hash,
        });

        return res.status(201).json({ success: true, data: event });
    } catch (err) {
        next(err);
    }
};

/**
 * GET /api/events
 * Retrieve events with optional filters: worker_id, workstation_id, start, end.
 */
const getEvents = async (req, res, next) => {
    try {
        const { worker_id, workstation_id, start, end, limit = 100 } = req.query;
        const filter = {};
        if (worker_id) filter.worker_id = worker_id;
        if (workstation_id) filter.workstation_id = workstation_id;
        if (start || end) {
            filter.timestamp = {};
            if (start) filter.timestamp.$gte = new Date(start);
            if (end) filter.timestamp.$lte = new Date(end);
        }

        const events = await Event.find(filter)
            .sort({ timestamp: -1 })
            .limit(parseInt(limit))
            .lean();

        return res.status(200).json({ success: true, count: events.length, data: events });
    } catch (err) {
        next(err);
    }
};

module.exports = { ingestEvent, getEvents };
