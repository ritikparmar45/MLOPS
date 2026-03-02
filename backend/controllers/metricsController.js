const { getWorkerMetrics, getWorkstationMetrics, getFactoryMetrics } = require('../services/metricsService');

// GET /api/metrics/workers
const getAllWorkerMetrics = async (req, res, next) => {
    try {
        const metrics = await getWorkerMetrics();
        res.status(200).json({ success: true, count: metrics.length, data: metrics });
    } catch (err) {
        next(err);
    }
};

// GET /api/metrics/workers/:id
const getSingleWorkerMetrics = async (req, res, next) => {
    try {
        const metrics = await getWorkerMetrics(req.params.id);
        if (!metrics.length) {
            return res.status(404).json({ success: false, error: `No data for worker: ${req.params.id}` });
        }
        res.status(200).json({ success: true, data: metrics[0] });
    } catch (err) {
        next(err);
    }
};

// GET /api/metrics/workstations
const getAllWorkstationMetrics = async (req, res, next) => {
    try {
        const metrics = await getWorkstationMetrics();
        res.status(200).json({ success: true, count: metrics.length, data: metrics });
    } catch (err) {
        next(err);
    }
};

// GET /api/metrics/workstations/:id
const getSingleWorkstationMetrics = async (req, res, next) => {
    try {
        const metrics = await getWorkstationMetrics(req.params.id);
        if (!metrics.length) {
            return res.status(404).json({ success: false, error: `No data for workstation: ${req.params.id}` });
        }
        res.status(200).json({ success: true, data: metrics[0] });
    } catch (err) {
        next(err);
    }
};

// GET /api/metrics/factory
const getFactory = async (req, res, next) => {
    try {
        const metrics = await getFactoryMetrics();
        res.status(200).json({ success: true, data: metrics });
    } catch (err) {
        next(err);
    }
};

module.exports = {
    getAllWorkerMetrics,
    getSingleWorkerMetrics,
    getAllWorkstationMetrics,
    getSingleWorkstationMetrics,
    getFactory,
};
