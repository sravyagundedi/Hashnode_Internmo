const express = require('express');
const router = express.Router();
const {
  getUserProfile,
  toggleFollowUser,
  updateUserProfile
} = require('../controllers/userController');
const { protect, optionalAuth } = require('../middleware/authMiddleware');

router.put('/me', protect, updateUserProfile);
router.post('/:id/follow', protect, toggleFollowUser);
router.get('/:id', optionalAuth, getUserProfile);

module.exports = router;
