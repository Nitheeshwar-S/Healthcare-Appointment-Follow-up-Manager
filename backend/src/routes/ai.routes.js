const express = require('express');
const router = express.Router();
const aiController = require('../controllers/ai.controller');
const { authenticate } = require('../middleware/auth.middleware');

router.use(authenticate);

router.post('/pre-visit-summary/retry', aiController.retryPreVisitSummary);
router.post('/post-visit-summary/retry', aiController.retryPostVisitSummary);

module.exports = router;
