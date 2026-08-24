const express = require('express');
const router = express.Router();
const calendarController = require('../controllers/calendar.controller');
const { authenticate } = require('../middleware/auth.middleware');

router.get('/google/connect', authenticate, calendarController.getConnectUrl);
router.get('/google/callback', calendarController.handleCallback);
router.post('/:appointmentId/sync', authenticate, calendarController.syncAppointment);

module.exports = router;
