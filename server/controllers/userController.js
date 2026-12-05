const User = require('../models/User');
const Post = require('../models/Post');
const Notification = require('../models/Notification');
const { recordActivity } = require('./activityController');

// @desc    Get user public profile and published posts
// @route   GET /api/users/:id
// @access  Public (optionalAuth for follow status)
const getUserProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).select(
      'name bio avatarUrl websiteUrl githubUrl twitterUrl techStack followers following createdAt'
    );

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // PUBLISHED posts only! Drafts must never appear in public profile
    const posts = await Post.find({
      author: user._id,
      status: 'published'
    })
      .sort({ createdAt: -1 })
      .populate('author', 'name avatarUrl bio')
      .populate('tags', 'name slug');

    const totalViews = posts.reduce((acc, p) => acc + (p.views || 0), 0);
    const totalLikes = posts.reduce((acc, p) => acc + (p.likes ? p.likes.length : 0), 0);

    const followersList = user.followers || [];
    const followingList = user.following || [];
    const isFollowing = Boolean(
      req.user &&
        followersList.some((fid) => fid.toString() === req.user._id.toString())
    );

    const userObj = user.toObject();
    delete userObj.followers;
    delete userObj.following;

    return res.json({
      user: {
        ...userObj,
        followersCount: followersList.length,
        followingCount: followingList.length,
        isFollowing
      },
      stats: {
        totalPosts: posts.length,
        totalViews,
        totalLikes
      },
      posts
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Follow or unfollow a user
// @route   POST /api/users/:id/follow
// @access  Private
const toggleFollowUser = async (req, res, next) => {
  try {
    const targetUserId = req.params.id;
    const currentUserId = req.user._id.toString();

    if (targetUserId === currentUserId) {
      return res.status(400).json({ message: 'You cannot follow yourself' });
    }

    const [targetUser, currentUser] = await Promise.all([
      User.findById(targetUserId),
      User.findById(currentUserId)
    ]);

    if (!targetUser) {
      return res.status(404).json({ message: 'User not found' });
    }

    targetUser.followers = targetUser.followers || [];
    currentUser.following = currentUser.following || [];

    const existingIndex = targetUser.followers.findIndex(
      (id) => id.toString() === currentUserId
    );
    let isFollowing = false;

    if (existingIndex > -1) {
      targetUser.followers.splice(existingIndex, 1);
      currentUser.following = currentUser.following.filter(
        (id) => id.toString() !== targetUserId
      );
      isFollowing = false;
    } else {
      targetUser.followers.push(req.user._id);
      if (!currentUser.following.some((id) => id.toString() === targetUserId)) {
        currentUser.following.push(targetUser._id);
      }
      isFollowing = true;

      // Send real-time follow notification
      try {
        const notification = await Notification.create({
          recipient: targetUser._id,
          sender: req.user._id,
          type: 'follow'
        });

        const populatedNotification = await Notification.findById(notification._id).populate(
          'sender',
          'name avatarUrl'
        );

        if (req.io) {
          req.io
            .to(`user:${targetUser._id.toString()}`)
            .emit('notification:new', populatedNotification);

          recordActivity(req.io, {
            type: 'user_followed',
            user: req.user._id,
            text: `started following ${targetUser.name}`
          });
        }
      } catch (notifErr) {
        console.error('Follow notification failed:', notifErr.message);
      }
    }

    await Promise.all([targetUser.save(), currentUser.save()]);

    return res.json({
      isFollowing,
      followersCount: targetUser.followers.length,
      followingCount: currentUser.following.length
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

    const { name, bio, avatarUrl, websiteUrl, githubUrl, twitterUrl, techStack } = req.body;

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

    if (websiteUrl !== undefined) {
      user.websiteUrl = String(websiteUrl).trim();
    }

    if (githubUrl !== undefined) {
      user.githubUrl = String(githubUrl).trim();
    }

    if (twitterUrl !== undefined) {
      user.twitterUrl = String(twitterUrl).trim();
    }

    if (techStack !== undefined && Array.isArray(techStack)) {
      user.techStack = [
        ...new Set(
          techStack
            .map((t) => String(t).trim())
            .filter((t) => t.length > 0 && t.length <= 30)
        )
      ].slice(0, 12);
    }

    const updatedUser = await user.save();

    return res.json({
      _id: updatedUser._id,
      name: updatedUser.name,
      email: updatedUser.email,
      bio: updatedUser.bio,
      avatarUrl: updatedUser.avatarUrl,
      websiteUrl: updatedUser.websiteUrl || '',
      githubUrl: updatedUser.githubUrl || '',
      twitterUrl: updatedUser.twitterUrl || '',
      techStack: updatedUser.techStack || [],
      createdAt: updatedUser.createdAt
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getUserProfile,
  toggleFollowUser,
  updateUserProfile
};
