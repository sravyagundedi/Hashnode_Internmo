const express = require('express');
const router = express.Router();
const {
  getPosts,
  globalSearch,
  getMyAnalytics,
  getMyPosts,
  getRelatedPosts,
  getPostBySlug,
  getPostById,
  createPost,
  updatePost,
  deletePost,
  toggleLikePost,
  toggleBookmarkPost,
  getBookmarkedPosts
} = require('../controllers/postController');
const { protect, optionalAuth } = require('../middleware/authMiddleware');
const { commentRoutes } = require('./commentRoutes');

// Mount nested comments route: /api/posts/:postId/comments
router.use('/:postId/comments', commentRoutes);

// Public / optional auth route: get published posts (supports following feed)
router.get('/', optionalAuth, getPosts);

// Global search (MUST be registered BEFORE /:slug)
router.get('/search/global', globalSearch);

// Author analytics (MUST be registered BEFORE /:slug)
router.get('/analytics', protect, getMyAnalytics);

// Protected route: get current user's posts (MUST be registered BEFORE /:slug)
router.get('/mine', protect, getMyPosts);

// Protected route: get user's bookmarked posts (MUST be registered BEFORE /:slug)
router.get('/bookmarked', protect, getBookmarkedPosts);

// Protected route: get post by ID for editor
router.get('/id/:id', protect, getPostById);

// Public route: related articles by slug
router.get('/:slug/related', getRelatedPosts);

// Public / optional auth route: get single post by slug (drafts visible only to author)
router.get('/:slug', optionalAuth, getPostBySlug);

// Protected routes: create, update, delete, like, bookmark
router.post('/', protect, createPost);
router.post('/:id/like', protect, toggleLikePost);
router.post('/:id/bookmark', protect, toggleBookmarkPost);
router.put('/:id', protect, updatePost);
router.delete('/:id', protect, deletePost);

module.exports = router;
