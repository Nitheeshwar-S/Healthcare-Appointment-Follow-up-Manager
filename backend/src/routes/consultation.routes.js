const express = require('express');
const router = express.Router();
const consultationController = require('../controllers/consultation.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { authorize } = require('../middleware/role.middleware');

router.use(authenticate);

router.post('/appointments/:id/consultation', authorize('DOCTOR'), consultationController.createConsultation);
router.get('/appointments/:id', consultationController.getConsultation);

module.exports = router;
