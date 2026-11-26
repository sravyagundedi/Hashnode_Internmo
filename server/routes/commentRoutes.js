const express = require('express');
const router = express.Router({ mergeParams: true });
const {
  getComments,
  createComment,
  deleteComment
} = require('../controllers/commentController');
const { protect } = require('../middleware/authMiddleware');

router.get('/', getComments);
router.post('/', protect, createComment);

module.exports = {
  commentRoutes: router,
  deleteCommentRoute: deleteComment
};
