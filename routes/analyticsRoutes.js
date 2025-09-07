const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/analyticsController');
const auth = require('../middleware/auth');

// Passenger/Driver/Admin can fetch their ride history via external service
router.get('/rides/history', auth(), ctrl.getRideHistory);

module.exports = router;

