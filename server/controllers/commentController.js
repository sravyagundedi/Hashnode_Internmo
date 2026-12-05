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

// @desc    Create a new comment (or reply) on a post
// @route   POST /api/posts/:postId/comments
// @access  Private
const createComment = async (req, res, next) => {
  try {
    const { content, parentComment } = req.body;
    const { postId } = req.params;

    if (!content || !content.trim()) {
      return res.status(400).json({ message: 'Comment content cannot be empty' });
    }

    const post = await Post.findById(postId);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    let parentCommentDoc = null;
    if (parentComment) {
      parentCommentDoc = await Comment.findById(parentComment);
      if (!parentCommentDoc || parentCommentDoc.post.toString() !== postId.toString()) {
        return res.status(400).json({ message: 'Invalid parent comment for this article' });
      }
    }

    const comment = await Comment.create({
      post: postId,
      author: req.user._id,
      parentComment: parentCommentDoc ? parentCommentDoc._id : null,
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
        text: parentCommentDoc ? `replied on "${post.title}"` : `commented on "${post.title}"`
      });
    }

    // Helper to send a notification without failing the request
    const dispatchNotification = async (recipientId, type) => {
      try {
        const notification = await Notification.create({
          recipient: recipientId,
          sender: req.user._id,
          type,
          post: post._id,
          comment: comment._id
        });

        const populatedNotification = await Notification.findById(notification._id)
          .populate('sender', 'name avatarUrl')
          .populate('post', 'title slug');

        if (req.io) {
          req.io
            .to(`user:${recipientId.toString()}`)
            .emit('notification:new', populatedNotification);
        }
      } catch (notifErr) {
        console.error('Notification creation failed:', notifErr.message);
      }
    };

    const currentUserIdStr = req.user._id.toString();
    const postAuthorIdStr = post.author.toString();
    const parentAuthorIdStr = parentCommentDoc ? parentCommentDoc.author.toString() : null;

    // Notify parent comment author if replying to someone else
    if (parentAuthorIdStr && parentAuthorIdStr !== currentUserIdStr) {
      await dispatchNotification(parentAuthorIdStr, 'reply');
    }

    // Notify post author if commenter is not post author (and wasn't already notified as parent author)
    if (postAuthorIdStr !== currentUserIdStr && postAuthorIdStr !== parentAuthorIdStr) {
      await dispatchNotification(postAuthorIdStr, 'comment');
    }

    return res.status(201).json(populatedComment);
  } catch (error) {
    next(error);
  }
};

// @desc    Toggle like on a comment
// @route   POST /api/comments/:id/like
// @access  Private
const toggleLikeComment = async (req, res, next) => {
  try {
    const comment = await Comment.findById(req.params.id);
    if (!comment) {
      return res.status(404).json({ message: 'Comment not found' });
    }

    comment.likes = comment.likes || [];
    const userId = req.user._id.toString();
    const existingIndex = comment.likes.findIndex((id) => id.toString() === userId);
    let hasLiked = false;

    if (existingIndex > -1) {
      comment.likes.splice(existingIndex, 1);
      hasLiked = false;
    } else {
      comment.likes.push(req.user._id);
      hasLiked = true;
    }

    await comment.save();

    const payload = {
      commentId: comment._id.toString(),
      postId: comment.post.toString(),
      likesCount: comment.likes.length,
      likes: comment.likes,
      userId,
      hasLiked
    };

    if (req.io) {
      req.io.to(`post:${comment.post.toString()}`).emit('comment:liked', payload);
    }

    return res.json(payload);
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a comment (and its replies)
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

    // Collect descendant reply IDs iteratively to cascade clean up
    const toDeleteIds = [comment._id];
    let frontier = [comment._id];
    while (frontier.length > 0) {
      const children = await Comment.find({ parentComment: { $in: frontier } }).select('_id');
      if (children.length === 0) break;
      frontier = children.map((c) => c._id);
      toDeleteIds.push(...frontier);
    }

    await Comment.deleteMany({ _id: { $in: toDeleteIds } });

    const deletedIds = toDeleteIds.map((id) => id.toString());

    // Broadcast comment deletion in real time
    if (req.io) {
      req.io.to(`post:${postId}`).emit('comment:deleted', { commentId, deletedIds });
    }

    return res.json({ message: 'Comment removed', commentId, deletedIds });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getComments,
  createComment,
  toggleLikeComment,
  deleteComment
};
