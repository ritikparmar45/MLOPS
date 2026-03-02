/**
 * StationTable — renders workstation metrics with filter dropdown.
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

const STATION_ICONS = { S1: '🔧', S2: '⚙️', S3: '🔍', S4: '📦', S5: '🔥', S6: '📋' };
const STATION_NAMES = {
    S1: 'Assembly Line A',
    S2: 'Assembly Line B',
    S3: 'Quality Control',
    S4: 'Packaging Unit',
    S5: 'Welding Bay',
    S6: 'Inspection Desk',
};

const StationTable = ({ workstations = [], filterStation, onFilterChange }) => {
    const filtered = filterStation
        ? workstations.filter((s) => s.workstation_id === filterStation)
        : workstations;

    return (
        <div className="glass-card animate-fade-in">
            <div className="p-5 flex items-center justify-between border-b border-surface-border">
                <div className="flex items-center gap-3">
                    <span className="text-xl">🏭</span>
                    <h2 className="text-lg font-semibold text-white">Workstation Analytics</h2>
                    <span className="text-xs text-slate-500 bg-surface px-2 py-0.5 rounded-full">
                        {filtered.length} stations
                    </span>
                </div>
                <select
                    className="select-input"
                    value={filterStation || ''}
                    onChange={(e) => onFilterChange(e.target.value || null)}
                >
                    <option value="">All Stations</option>
                    {workstations.map((s) => (
                        <option key={s.workstation_id} value={s.workstation_id}>
                            {STATION_NAMES[s.workstation_id] || s.workstation_id}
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
                                <th>Station</th>
                                <th>Occupancy (hrs)</th>
                                <th>Utilization</th>
                                <th>Units Produced</th>
                                <th>Throughput (u/hr)</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filtered.map((s) => (
                                <tr key={s.workstation_id} className="animate-fade-in">
                                    <td>
                                        <div className="flex items-center gap-3">
                                            <span className="text-xl">{STATION_ICONS[s.workstation_id] || '🔩'}</span>
                                            <div>
                                                <p className="font-medium text-slate-200">
                                                    {STATION_NAMES[s.workstation_id] || s.workstation_id}
                                                </p>
                                                <p className="text-xs text-slate-500">{s.workstation_id}</p>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="text-brand-400 font-semibold">{s.occupancy_time_hours}h</td>
                                    <td>
                                        <UtilBadge pct={s.utilization_percentage} />
                                    </td>
                                    <td className="text-slate-200 font-semibold">{s.total_units_produced}</td>
                                    <td className="text-slate-300">{s.throughput_rate}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
        </div>
    );
};

export default StationTable;
