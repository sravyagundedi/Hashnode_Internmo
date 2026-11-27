const Comment = require('../models/Comment');
const Post = require('../models/Post');
const Notification = require('../models/Notification');
const { recordActivity } = require('./activityController');

// @desc    Get all comments for a post
// @route   GET /api/posts/:postId/comments
// @access  Public
const getComments = async (req, res, next) => {
  try {
    const comments = await Comment.find({ post: req.params.postId })
      .sort({ createdAt: 1 })
      .populate('author', 'name avatarUrl bio');

    return res.json(comments);
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new comment on a post
// @route   POST /api/posts/:postId/comments
// @access  Private
const createComment = async (req, res, next) => {
  try {
    const { content } = req.body;
    const { postId } = req.params;

    if (!content || !content.trim()) {
      return res.status(400).json({ message: 'Comment content cannot be empty' });
    }

    const post = await Post.findById(postId);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    const comment = await Comment.create({
      post: postId,
      author: req.user._id,
      content: content.trim()
    });

    const populatedComment = await Comment.findById(comment._id).populate(
      'author',
      'name avatarUrl bio'
    );

    // Broadcast new comment to all users viewing this post in real time
    if (req.io) {
      req.io.to(`post:${postId}`).emit('comment:new', populatedComment);
      recordActivity(req.io, {
        type: 'comment_posted',
        user: req.user._id,
        post: post._id,
        text: `commented on "${post.title}"`
      });
    }

    // Send real-time notification to post author if commenter is not author
    if (post.author.toString() !== req.user._id.toString()) {
      try {
        const notification = await Notification.create({
          recipient: post.author,
          sender: req.user._id,
          type: 'comment',
          post: post._id,
          comment: comment._id
        });

        const populatedNotification = await Notification.findById(notification._id)
          .populate('sender', 'name avatarUrl')
          .populate('post', 'title slug');

        if (req.io) {
          req.io
            .to(`user:${post.author.toString()}`)
            .emit('notification:new', populatedNotification);
        }
      } catch (notifErr) {
        console.error('Notification creation failed:', notifErr.message);
      }
    }

    return res.status(201).json(populatedComment);
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a comment
// @route   DELETE /api/comments/:id
// @access  Private (Comment author or Post author)
const deleteComment = async (req, res, next) => {
  try {
    const comment = await Comment.findById(req.params.id);
    if (!comment) {
      return res.status(404).json({ message: 'Comment not found' });
    }

    const post = await Post.findById(comment.post);

    const isCommentAuthor = comment.author.toString() === req.user._id.toString();
    const isPostAuthor = post && post.author.toString() === req.user._id.toString();

    if (!isCommentAuthor && !isPostAuthor) {
      return res.status(403).json({ message: 'Not authorized to delete this comment' });
    }

    const postId = comment.post.toString();
    const commentId = comment._id.toString();

    await comment.deleteOne();

    // Broadcast comment deletion in real time
    if (req.io) {
      req.io.to(`post:${postId}`).emit('comment:deleted', { commentId });
    }

    return res.json({ message: 'Comment removed', commentId });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getComments,
  createComment,
  deleteComment
};
