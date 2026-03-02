/**
 * MetricCard — displays a single KPI with icon, label, and value.
 * Used in the factory summary row at the top of the dashboard.
 */
const MetricCard = ({ icon, label, value, unit = '', color = 'brand', trend }) => {
    const colorMap = {
        brand: 'from-brand-600/20 to-brand-800/10 border-brand-600/30 text-brand-400',
        emerald: 'from-emerald-600/20 to-emerald-800/10 border-emerald-600/30 text-emerald-400',
        amber: 'from-amber-600/20 to-amber-800/10 border-amber-600/30 text-amber-400',
        rose: 'from-rose-600/20 to-rose-800/10 border-rose-600/30 text-rose-400',
    };
    const cls = colorMap[color] || colorMap.brand;

    return (
        <div
            className={`glass-card bg-gradient-to-br ${cls} p-6 animate-slide-up flex flex-col gap-3 hover:scale-[1.02] transition-transform duration-200`}
        >
            <div className="flex items-center justify-between">
                <span className="text-2xl">{icon}</span>
                {trend !== undefined && (
                    <span
                        className={`text-xs font-semibold px-2 py-0.5 rounded-full ${trend >= 0
                                ? 'bg-emerald-500/20 text-emerald-400'
                                : 'bg-rose-500/20 text-rose-400'
                            }`}
                    >
                        {trend >= 0 ? '▲' : '▼'} {Math.abs(trend)}%
                    </span>
                )}
            </div>
            <div>
                <p className="metric-label">{label}</p>
                <p className="metric-value mt-1">
                    {value !== null && value !== undefined ? value : '—'}
                    {unit && <span className="text-lg font-medium text-slate-400 ml-1">{unit}</span>}
                </p>
            </div>
        </div>
    );
};

export default MetricCard;
