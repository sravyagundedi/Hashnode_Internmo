const Activity = require('../models/Activity');

// Helper to record platform activity and broadcast in real time
const recordActivity = async (io, { type, user, post, text }) => {
  try {
    const activity = await Activity.create({
      type,
      user,
      post: post || undefined,
      text
    });

    const populated = await Activity.findById(activity._id)
      .populate('user', 'name avatarUrl')
      .populate('post', 'title slug');

    if (io) {
      io.emit('activity:new', populated);
    }

    return populated;
  } catch (err) {
    console.error('Failed to record activity:', err.message);
  }
};

// @desc    Get recent platform activity
// @route   GET /api/activity
// @access  Public
const getRecentActivity = async (req, res, next) => {
  try {
    const activities = await Activity.find({})
      .sort({ createdAt: -1 })
      .limit(30)
      .populate('user', 'name avatarUrl')
      .populate('post', 'title slug');

    return res.json(activities);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  recordActivity,
  getRecentActivity
};
