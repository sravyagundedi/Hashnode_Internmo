const express = require('express');
const router = express.Router();
const {
  getPosts,
  getMyPosts,
  getPostBySlug,
  getPostById,
  createPost,
  updatePost,
  deletePost,
  toggleLikePost
} = require('../controllers/postController');
const { protect, optionalAuth } = require('../middleware/authMiddleware');
const { commentRoutes } = require('./commentRoutes');

// Mount nested comments route: /api/posts/:postId/comments
router.use('/:postId/comments', commentRoutes);

// Public route: get published posts
router.get('/', getPosts);

// Protected route: get current user's posts (MUST be registered BEFORE /:slug)
router.get('/mine', protect, getMyPosts);

// Protected route: get post by ID for editor
router.get('/id/:id', protect, getPostById);

// Public / optional auth route: get single post by slug (drafts visible only to author)
router.get('/:slug', optionalAuth, getPostBySlug);

// Protected routes: create, update, delete, like
router.post('/', protect, createPost);
router.post('/:id/like', protect, toggleLikePost);
router.put('/:id', protect, updatePost);
router.delete('/:id', protect, deletePost);

module.exports = router;
