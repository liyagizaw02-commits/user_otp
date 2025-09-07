const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const ctrl = require('../controllers/rewardController');

// Get current passenger rewards
router.get('/me', auth(), ctrl.getMyRewards);

// Sync rewards from trip history (completed rides)
router.post('/me/sync', auth(), ctrl.syncMyRewards);

module.exports = router;

