const Event = require('../models/Event');
const SHIFT_HOURS = Number(process.env.SHIFT_DURATION_HOURS) || 8;
const SHIFT_MS = SHIFT_HOURS * 60 * 60 * 1000;
const computeDurations = (events) => {
    const durations = { working: 0, idle: 0, absent: 0 };
    let totalUnits = 0;
    if (!events || events.length === 0) return { durations, totalUnits };
    const shiftStart = new Date(events[0].timestamp).getTime();
    const shiftEnd = shiftStart + SHIFT_MS;
    for (let i = 0; i < events.length; i++) {
        const current = events[i];
        const currentTime = new Date(current.timestamp).getTime();
        if (current.event_type === 'product_count') {
            totalUnits += current.count || 0;
            continue;
        }
        let nextTime;
        if (i + 1 < events.length) {
            nextTime = new Date(events[i + 1].timestamp).getTime();
            let j = i + 1;
            while (j < events.length && events[j].event_type === 'product_count') {
                j++;
            }
            nextTime = j < events.length ? new Date(events[j].timestamp).getTime() : shiftEnd;
        } else {
            nextTime = shiftEnd;
        }
        const duration = Math.max(0, Math.min(nextTime, shiftEnd) - Math.max(currentTime, shiftStart));
        if (durations[current.event_type] !== undefined) {
            durations[current.event_type] += duration;
        }
    }
    return { durations, totalUnits };
};
const msToHours = (ms) => parseFloat((ms / (1000 * 60 * 60)).toFixed(2));
const getWorkerMetrics = async (worker_id = null) => {
    const match = worker_id ? { worker_id } : {};
    const events = await Event.find(match).sort({ worker_id: 1, timestamp: 1 }).lean();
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
        const utilization =
            totalShiftMs > 0 ? parseFloat(((activeMs / totalShiftMs) * 100).toFixed(1)) : 0;
        const activeHours = msToHours(activeMs);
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
        const occupancyMs = durations.working;
        const occupancyHours = msToHours(occupancyMs);
        const utilization =
            SHIFT_MS > 0 ? parseFloat(((occupancyMs / SHIFT_MS) * 100).toFixed(1)) : 0;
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
    const totalProductiveHours = parseFloat(
        workerMetrics.reduce((sum, w) => sum + w.total_active_time_hours, 0).toFixed(2)
    );
    const totalProductionCount = stationMetrics.reduce((sum, s) => sum + s.total_units_produced, 0);
    const avgProductionRate = parseFloat(
        (workerMetrics.reduce((sum, w) => sum + w.units_per_hour, 0) / workerMetrics.length).toFixed(2)
    );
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
