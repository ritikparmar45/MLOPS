import { useState } from 'react';

const WORKER_NAMES = {
    W1: 'Alice Johnson',
    W2: 'Bob Martinez',
    W3: 'Carol Singh',
    W4: 'David Chen',
    W5: 'Eva Patel',
    W6: 'Frank Okafor',
};

/**
 * Utilization badge with color based on percentage
 */
const UtilBadge = ({ pct }) => {
    const color =
        pct >= 80 ? 'bg-emerald-500/20 text-emerald-400' :
            pct >= 60 ? 'bg-amber-500/20 text-amber-400' :
                'bg-rose-500/20 text-rose-400';
    return (
        <span className={`status-badge ${color}`}>
            <span className="w-1.5 h-1.5 rounded-full bg-current" />
            {pct}%
        </span>
    );
};

/**
 * WorkerTable — renders worker metrics with filter dropdown.
 */
const WorkerTable = ({ workers = [], filterWorker, onFilterChange }) => {
    const filtered = filterWorker ? workers.filter((w) => w.worker_id === filterWorker) : workers;

    return (
        <div className="glass-card animate-fade-in">
            <div className="p-5 flex items-center justify-between border-b border-surface-border">
                <div className="flex items-center gap-3">
                    <span className="text-xl">👷</span>
                    <h2 className="text-lg font-semibold text-white">Worker Productivity</h2>
                    <span className="text-xs text-slate-500 bg-surface px-2 py-0.5 rounded-full">
                        {filtered.length} workers
                    </span>
                </div>
                <select
                    className="select-input"
                    value={filterWorker || ''}
                    onChange={(e) => onFilterChange(e.target.value || null)}
                >
                    <option value="">All Workers</option>
                    {workers.map((w) => (
                        <option key={w.worker_id} value={w.worker_id}>
                            {WORKER_NAMES[w.worker_id] || w.worker_id}
                        </option>
                    ))}
                </select>
            </div>

            <div className="overflow-x-auto">
                {filtered.length === 0 ? (
                    <div className="p-10 text-center text-slate-500">No data available</div>
                ) : (
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th>Worker</th>
                                <th>Active Time (hrs)</th>
                                <th>Idle Time (hrs)</th>
                                <th>Utilization</th>
                                <th>Units Produced</th>
                                <th>Units / Hour</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filtered.map((w) => (
                                <tr key={w.worker_id} className="animate-fade-in">
                                    <td>
                                        <div className="flex items-center gap-3">
                                            <div className="w-8 h-8 rounded-full bg-brand-600/30 border border-brand-500/40 flex items-center justify-center text-xs font-bold text-brand-400">
                                                {w.worker_id}
                                            </div>
                                            <span className="font-medium text-slate-200">
                                                {WORKER_NAMES[w.worker_id] || w.worker_id}
                                            </span>
                                        </div>
                                    </td>
                                    <td className="text-emerald-400 font-semibold">{w.total_active_time_hours}h</td>
                                    <td className="text-amber-400 font-semibold">{w.total_idle_time_hours}h</td>
                                    <td>
                                        <UtilBadge pct={w.utilization_percentage} />
                                    </td>
                                    <td className="text-slate-200 font-semibold">{w.total_units_produced}</td>
                                    <td className="text-slate-300">{w.units_per_hour}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
        </div>
    );
};

export default WorkerTable;
