const express = require('express');
const router = express.Router();
const {
    getAllWorkerMetrics,
    getSingleWorkerMetrics,
    getAllWorkstationMetrics,
    getSingleWorkstationMetrics,
    getFactory,
} = require('../controllers/metricsController');

router.get('/workers', getAllWorkerMetrics);
router.get('/workers/:id', getSingleWorkerMetrics);
router.get('/workstations', getAllWorkstationMetrics);
router.get('/workstations/:id', getSingleWorkstationMetrics);
router.get('/factory', getFactory);

module.exports = router;
