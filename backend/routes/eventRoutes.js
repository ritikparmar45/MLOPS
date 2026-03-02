const express = require('express');
const router = express.Router();
const { ingestEvent, getEvents } = require('../controllers/eventController');
router.post('/', ingestEvent);
router.get('/', getEvents);
module.exports = router;
