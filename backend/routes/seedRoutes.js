const express = require('express');
const router = express.Router();
const { seedDatabase } = require('../controllers/seedController');

// POST /api/seed — clear and re-seed all data
router.post('/', seedDatabase);

module.exports = router;
