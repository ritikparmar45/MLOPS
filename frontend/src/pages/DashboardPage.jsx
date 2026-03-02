import { useState } from 'react';
import useMetrics from '../hooks/useMetrics';
import MetricCard from '../components/MetricCard';
import WorkerTable from '../components/WorkerTable';
import StationTable from '../components/StationTable';
import { seedDatabase } from '../services/api';

/**
 * DashboardPage — the main view of the AI Worker Productivity Dashboard.
 * Shows factory summary cards, worker table, and workstation table.
 * Auto-refreshes every 30 seconds via the useMetrics hook.
 */
const DashboardPage = () => {
    const { factory, workers, workstations, loading, error, refresh, lastUpdated } = useMetrics();
    const [filterWorker, setFilterWorker] = useState(null);
    const [filterStation, setFilterStation] = useState(null);
    const [seeding, setSeeding] = useState(false);
    const [seedMsg, setSeedMsg] = useState(null);

    const handleSeed = async () => {
        setSeeding(true);
        setSeedMsg(null);
        try {
            const res = await seedDatabase();
            setSeedMsg({ type: 'success', text: `✅ Seeded: ${res.workers} workers, ${res.workstations} stations, ${res.events_inserted} events.` });
            await refresh();
        } catch (err) {
            setSeedMsg({ type: 'error', text: `❌ Seed failed: ${err.message}` });
        } finally {
            setSeeding(false);
        }
    };

    return (
        <div className="min-h-screen bg-surface">
            {/* Header */}
            <header className="border-b border-surface-border bg-surface-card/60 backdrop-blur sticky top-0 z-30">
                <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-600 to-brand-800 flex items-center justify-center shadow-lg shadow-brand-900/50">
                            <span className="text-lg">🤖</span>
                        </div>
                        <div>
                            <h1 className="text-xl font-bold text-white tracking-tight">
                                AI Productivity Dashboard
                            </h1>
                            <p className="text-xs text-slate-500">Factory Floor · Real-time Analytics</p>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        {lastUpdated && (
                            <span className="text-xs text-slate-500 hidden sm:block">
                                Updated {lastUpdated.toLocaleTimeString()}
                            </span>
                        )}
                        <button
                            onClick={refresh}
                            className="btn-secondary gap-2"
                            disabled={loading}
                        >
                            <span className={loading ? 'animate-spin' : ''}>🔄</span>
                            <span className="hidden sm:inline">Refresh</span>
                        </button>
                        <button
                            onClick={handleSeed}
                            disabled={seeding}
                            className="btn-primary"
                        >
                            {seeding ? <span className="animate-spin">⚙️</span> : '🌱'}
                            <span className="hidden sm:inline">{seeding ? 'Seeding…' : 'Seed Data'}</span>
                        </button>
                    </div>
                </div>
            </header>

            {/* Seed message banner */}
            {seedMsg && (
                <div
                    className={`mx-6 mt-4 max-w-7xl mx-auto px-6 py-3 rounded-xl text-sm font-medium animate-slide-up ${seedMsg.type === 'success'
                            ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-400'
                            : 'bg-rose-500/10 border border-rose-500/30 text-rose-400'
                        }`}
                >
                    {seedMsg.text}
                </div>
            )}

            <main className="max-w-7xl mx-auto px-6 py-8 space-y-8">
                {/* Error state */}
                {error && (
                    <div className="glass-card p-6 border-rose-600/30 bg-rose-600/10 text-rose-400 text-sm animate-fade-in">
                        ⚠️ {error} — Make sure the backend is running and data is seeded.
                    </div>
                )}

                {/* Loading skeleton */}
                {loading && !factory && (
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                        {[...Array(4)].map((_, i) => (
                            <div key={i} className="glass-card p-6 h-32 animate-pulse bg-slate-800/50" />
                        ))}
                    </div>
                )}

                {/* ─── Factory Summary Cards ─── */}
                {factory && (
                    <section>
                        <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-4">
                            Factory Overview
                        </h2>
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                            <MetricCard
                                icon="⏰"
                                label="Total Productive Time"
                                value={factory.total_productive_time_hours}
                                unit="hrs"
                                color="brand"
                            />
                            <MetricCard
                                icon="📦"
                                label="Total Production"
                                value={factory.total_production_count}
                                unit="units"
                                color="emerald"
                            />
                            <MetricCard
                                icon="📊"
                                label="Avg Utilization"
                                value={factory.average_utilization_percentage}
                                unit="%"
                                color="amber"
                            />
                            <MetricCard
                                icon="🚀"
                                label="Avg Production Rate"
                                value={factory.average_production_rate}
                                unit="u/hr"
                                color="rose"
                            />
                        </div>
                    </section>
                )}

                {/* ─── Live Status Bar ─── */}
                <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse-slow" />
                    <span>Auto-refreshing every 30s</span>
                    {workers.length > 0 && (
                        <>
                            <span className="text-slate-700">·</span>
                            <span>{workers.length} workers tracked</span>
                            <span className="text-slate-700">·</span>
                            <span>{workstations.length} stations active</span>
                        </>
                    )}
                </div>

                {/* ─── Worker Table ─── */}
                <section>
                    <WorkerTable
                        workers={workers}
                        filterWorker={filterWorker}
                        onFilterChange={setFilterWorker}
                    />
                </section>

                {/* ─── Workstation Table ─── */}
                <section>
                    <StationTable
                        workstations={workstations}
                        filterStation={filterStation}
                        onFilterChange={setFilterStation}
                    />
                </section>
            </main>

            {/* Footer */}
            <footer className="border-t border-surface-border mt-16 py-6 text-center text-xs text-slate-600">
                AI-Powered Worker Productivity Dashboard · Built with MERN stack · Data refreshes every 30s
            </footer>
        </div>
    );
};

export default DashboardPage;
