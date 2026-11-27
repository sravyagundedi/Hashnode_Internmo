const express = require('express');
const router = express.Router();
const { getRecentActivity } = require('../controllers/activityController');

router.get('/', getRecentActivity);

module.exports = router;
