const express = require('express');
const router = express.Router();
const appointmentController = require('../controllers/appointment.controller');
const { authenticate } = require('../middleware/auth.middleware');

router.use(authenticate);

router.post('/hold', appointmentController.holdSlot);
router.post('/', appointmentController.createAppointment);
router.get('/', appointmentController.getAppointments);
router.get('/:id', appointmentController.getAppointmentById);
router.post('/:id/cancel', appointmentController.cancelAppointment);
router.patch('/:id/reschedule', appointmentController.rescheduleAppointment);

module.exports = router;
