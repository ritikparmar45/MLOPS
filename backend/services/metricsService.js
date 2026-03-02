const Event = require('../models/Event');

/**
 * ASSUMPTIONS (documented as required):
 *
 * 1. SHIFT DURATION: One shift = 8 hours (configurable via SHIFT_DURATION_HOURS env var).
 *    If no events exist for a worker, their active/idle time = 0.
 *
 * 2. DURATION CALCULATION: Time between consecutive events (sorted by timestamp)
 *    determines how long a worker was in a particular state.
 *    e.g., Event A at 09:00 (working), Event B at 09:30 (idle) → 30 min of "working" time.
 *
 * 3. LAST EVENT: If no subsequent event exists after the last event of the shift,
 *    we assume the state lasted until SHIFT_END (start of first event + SHIFT_DURATION_HOURS).
 *    This prevents artificially long durations if a worker clocks out early.
 *
 * 4. PRODUCT_COUNT EVENTS: These are instantaneous (no duration). The `count` field
 *    accumulates the number of units produced at that moment.
 *
 * 5. ABSENT: If a worker's only events are "absent", total_active_time = 0.
 *
 * SCALING NOTES:
 *   - 5 cameras: single Node.js instance + single MongoDB node is sufficient.
 *   - 100+ cameras: use a message queue (Kafka/RabbitMQ) to buffer events. 
 *     Separate ingestion workers from the API server. Add MongoDB sharding by worker_id.
 *   - Multi-site: use MongoDB Atlas multi-region clusters. Route writes to nearest region.
 *     Aggregate metrics at a global level using aggregation pipelines or a data warehouse.
 */

const SHIFT_HOURS = Number(process.env.SHIFT_DURATION_HOURS) || 8;
const SHIFT_MS = SHIFT_HOURS * 60 * 60 * 1000;

// ─── HELPERS ─────────────────────────────────────────────────────────────────

/**
 * Given a sorted array of events for a single entity (worker or workstation),
 * compute cumulative durations (in ms) for each event_type and total units produced.
 */
const computeDurations = (events) => {
    const durations = { working: 0, idle: 0, absent: 0 };
    let totalUnits = 0;

    if (!events || events.length === 0) return { durations, totalUnits };

    // Determine shift end: first event timestamp + SHIFT_MS
    const shiftStart = new Date(events[0].timestamp).getTime();
    const shiftEnd = shiftStart + SHIFT_MS;

    for (let i = 0; i < events.length; i++) {
        const current = events[i];
        const currentTime = new Date(current.timestamp).getTime();

        // Accumulate product counts (instantaneous events)
        if (current.event_type === 'product_count') {
            totalUnits += current.count || 0;
            continue;
        }

        // Determine when this state ended: next event OR shift end
        let nextTime;
        if (i + 1 < events.length) {
            nextTime = new Date(events[i + 1].timestamp).getTime();
            // Skip if next event is a product_count (look further ahead for state transitions)
            let j = i + 1;
            while (j < events.length && events[j].event_type === 'product_count') {
                j++;
            }
            nextTime = j < events.length ? new Date(events[j].timestamp).getTime() : shiftEnd;
        } else {
            nextTime = shiftEnd;
        }

        // Duration is capped to shift end to avoid unrealistically long windows
        const duration = Math.max(0, Math.min(nextTime, shiftEnd) - Math.max(currentTime, shiftStart));

        if (durations[current.event_type] !== undefined) {
            durations[current.event_type] += duration;
        }
    }

    return { durations, totalUnits };
};

const msToHours = (ms) => parseFloat((ms / (1000 * 60 * 60)).toFixed(2));

// ─── WORKER METRICS ───────────────────────────────────────────────────────────

/**
 * Compute per-worker productivity metrics.
 * @param {string|null} worker_id - Filter to a single worker, or null for all workers.
 */
const getWorkerMetrics = async (worker_id = null) => {
    const match = worker_id ? { worker_id } : {};

    // Fetch all events, sorted by worker and timestamp
    const events = await Event.find(match).sort({ worker_id: 1, timestamp: 1 }).lean();

    // Group events by worker_id
    const byWorker = {};
    for (const ev of events) {
        if (!byWorker[ev.worker_id]) byWorker[ev.worker_id] = [];
        byWorker[ev.worker_id].push(ev);
    }

    const results = [];

    for (const [wid, workerEvents] of Object.entries(byWorker)) {
        const { durations, totalUnits } = computeDurations(workerEvents);

        const activeMs = durations.working;
        const idleMs = durations.idle;
        const totalTrackedMs = activeMs + idleMs + durations.absent;
        const totalShiftMs = SHIFT_MS;

        // Utilization = Active time / Total shift time
        const utilization =
            totalShiftMs > 0 ? parseFloat(((activeMs / totalShiftMs) * 100).toFixed(1)) : 0;

        const activeHours = msToHours(activeMs);
        // Units per hour = units produced / active hours (avoid division by zero)
        const unitsPerHour = activeHours > 0 ? parseFloat((totalUnits / activeHours).toFixed(2)) : 0;

        results.push({
            worker_id: wid,
            total_active_time_hours: activeHours,
            total_idle_time_hours: msToHours(idleMs),
            utilization_percentage: utilization,
            total_units_produced: totalUnits,
            units_per_hour: unitsPerHour,
        });
    }

    return results;
};

// ─── WORKSTATION METRICS ──────────────────────────────────────────────────────

/**
 * Compute per-workstation metrics.
 * @param {string|null} station_id - Filter to a single station, or null for all.
 */
const getWorkstationMetrics = async (station_id = null) => {
    const match = station_id ? { workstation_id: station_id } : {};

    const events = await Event.find(match).sort({ workstation_id: 1, timestamp: 1 }).lean();

    const byStation = {};
    for (const ev of events) {
        if (!byStation[ev.workstation_id]) byStation[ev.workstation_id] = [];
        byStation[ev.workstation_id].push(ev);
    }

    const results = [];

    for (const [sid, stationEvents] of Object.entries(byStation)) {
        const { durations, totalUnits } = computeDurations(stationEvents);

        // Occupancy = time station was "working" (actively in use)
        const occupancyMs = durations.working;
        const occupancyHours = msToHours(occupancyMs);

        // Station utilization = occupancy / total shift time
        const utilization =
            SHIFT_MS > 0 ? parseFloat(((occupancyMs / SHIFT_MS) * 100).toFixed(1)) : 0;

        // Throughput rate = units produced / occupancy hours
        const throughputRate =
            occupancyHours > 0 ? parseFloat((totalUnits / occupancyHours).toFixed(2)) : 0;

        results.push({
            workstation_id: sid,
            occupancy_time_hours: occupancyHours,
            utilization_percentage: utilization,
            total_units_produced: totalUnits,
            throughput_rate: throughputRate,
        });
    }

    return results;
};

// ─── FACTORY METRICS ──────────────────────────────────────────────────────────

/**
 * Compute factory-level aggregate metrics.
 */
const getFactoryMetrics = async () => {
    const workerMetrics = await getWorkerMetrics();
    const stationMetrics = await getWorkstationMetrics();

    if (!workerMetrics.length) {
        return {
            total_productive_time_hours: 0,
            total_production_count: 0,
            average_production_rate: 0,
            average_utilization_percentage: 0,
        };
    }

    // Sum of all workers' active times
    const totalProductiveHours = parseFloat(
        workerMetrics.reduce((sum, w) => sum + w.total_active_time_hours, 0).toFixed(2)
    );

    // Total units across all stations (to avoid double counting if a worker moves stations)
    const totalProductionCount = stationMetrics.reduce((sum, s) => sum + s.total_units_produced, 0);

    // Average production rate across all workers
    const avgProductionRate = parseFloat(
        (workerMetrics.reduce((sum, w) => sum + w.units_per_hour, 0) / workerMetrics.length).toFixed(2)
    );

    // Average utilization across all workers
    const avgUtilization = parseFloat(
        (
            workerMetrics.reduce((sum, w) => sum + w.utilization_percentage, 0) / workerMetrics.length
        ).toFixed(1)
    );

    return {
        total_productive_time_hours: totalProductiveHours,
        total_production_count: totalProductionCount,
        average_production_rate: avgProductionRate,
        average_utilization_percentage: avgUtilization,
    };
};

module.exports = { getWorkerMetrics, getWorkstationMetrics, getFactoryMetrics };
