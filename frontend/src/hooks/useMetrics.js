import { useState, useEffect, useCallback, useRef } from 'react';
import { fetchWorkerMetrics, fetchWorkstationMetrics, fetchFactoryMetrics } from '../services/api';

const REFRESH_INTERVAL_MS = 30000; // Auto-refresh every 30 seconds

/**
 * Custom hook: useMetrics
 * Fetches all dashboard metrics (factory, workers, workstations) in parallel.
 * Auto-refreshes every 30 seconds. Exposes a manual refresh function.
 */
const useMetrics = () => {
    const [data, setData] = useState({
        factory: null,
        workers: [],
        workstations: [],
    });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [lastUpdated, setLastUpdated] = useState(null);
    const intervalRef = useRef(null);

    const fetchAll = useCallback(async () => {
        try {
            setError(null);
            const [factoryRes, workersRes, stationsRes] = await Promise.all([
                fetchFactoryMetrics(),
                fetchWorkerMetrics(),
                fetchWorkstationMetrics(),
            ]);
            setData({
                factory: factoryRes.data,
                workers: workersRes.data || [],
                workstations: stationsRes.data || [],
            });
            setLastUpdated(new Date());
        } catch (err) {
            setError(err.message || 'Failed to fetch metrics');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchAll();
        intervalRef.current = setInterval(fetchAll, REFRESH_INTERVAL_MS);
        return () => clearInterval(intervalRef.current);
    }, [fetchAll]);

    return { ...data, loading, error, refresh: fetchAll, lastUpdated };
};

export default useMetrics;
