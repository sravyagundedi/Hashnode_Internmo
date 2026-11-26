const User = require('../models/User');
const Post = require('../models/Post');

// @desc    Get user public profile and published posts
// @route   GET /api/users/:id
// @access  Public
const getUserProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).select('name bio avatarUrl createdAt');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // PUBLISHED posts only! Drafts must never appear in public profile
    const posts = await Post.find({
      author: user._id,
      status: 'published'
    })
      .sort({ createdAt: -1 })
      .populate('tags', 'name slug');

    return res.json({
      user,
      posts
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update current user profile
// @route   PUT /api/users/me
// @access  Private
const updateUserProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const { name, bio, avatarUrl } = req.body;

    if (name && name.trim()) {
      user.name = name.trim();
    }

    if (bio !== undefined) {
      if (bio.length > 200) {
        return res.status(400).json({ message: 'Bio cannot exceed 200 characters' });
      }
      user.bio = bio;
    }

    if (avatarUrl !== undefined) {
      user.avatarUrl = avatarUrl;
    }

    const updatedUser = await user.save();

    return res.json({
      _id: updatedUser._id,
      name: updatedUser.name,
      email: updatedUser.email,
      bio: updatedUser.bio,
      avatarUrl: updatedUser.avatarUrl,
      createdAt: updatedUser.createdAt
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getUserProfile,
  updateUserProfile
};
