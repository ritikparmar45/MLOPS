const express = require('express');
const router = express.Router();
const { ingestEvent, getEvents } = require('../controllers/eventController');

// POST /api/events — ingest a new AI camera event
router.post('/', ingestEvent);

// GET /api/events — retrieve events with optional filters
router.get('/', getEvents);

module.exports = router;
