const express = require('express');
const router = express.Router();
const adminController = require('../controllers/admin.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { authorize } = require('../middleware/role.middleware');

router.use(authenticate, authorize('ADMIN'));

router.get('/dashboard', adminController.getDashboardStats);
router.post('/doctors', adminController.createDoctor);
router.patch('/doctors/:id', adminController.updateDoctor);
router.put('/doctors/:id/working-hours', adminController.updateWorkingHours);
router.post('/doctors/:id/leave', adminController.addDoctorLeave);
router.delete('/doctors/:id/leave/:leaveId', adminController.removeDoctorLeave);
router.get('/patients', adminController.getAllPatients);
router.get('/appointments', adminController.getAllAppointments);
router.get('/notifications', adminController.getNotificationsLog);

module.exports = router;
