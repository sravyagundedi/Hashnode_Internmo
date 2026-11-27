const Post = require('../models/Post');
const Tag = require('../models/Tag');
const User = require('../models/User');
const { slugify, generateUniqueSlug } = require('../utils/slugify');
const { recordActivity } = require('./activityController');

// Helper to resolve tag strings or objects to Tag ObjectIds
const resolveTagIds = async (tagsInput) => {
  if (!tagsInput || !Array.isArray(tagsInput)) return [];
  const tagIds = [];

  for (const item of tagsInput) {
    if (!item) continue;
    let name = '';
    if (typeof item === 'string') {
      name = item.trim();
    } else if (typeof item === 'object') {
      if (item._id && !item.name) {
        tagIds.push(item._id);
        continue;
      }
      name = (item.name || '').trim();
    }

    if (!name) continue;

    const slug = slugify(name);
    let tag = await Tag.findOne({
      $or: [{ slug }, { name: name.toLowerCase() }]
    });

    if (!tag) {
      tag = await Tag.create({
        name: name.toLowerCase(),
        slug: slug || 'tag'
      });
    }

    tagIds.push(tag._id);
  }

  return [...new Set(tagIds.map((id) => id.toString()))];
};

// @desc    Get published posts (public, search, filter by tag, pagination)
// @route   GET /api/posts
// @access  Public
const getPosts = async (req, res, next) => {
  try {
    const { search, tag, page, limit } = req.query;
    const query = { status: 'published' };

    // Search by title (case-insensitive)
    if (search && search.trim()) {
      query.title = { $regex: search.trim(), $options: 'i' };
    }

    // Filter by tag slug
    if (tag && tag.trim()) {
      const foundTag = await Tag.findOne({ slug: tag.trim().toLowerCase() });
      if (foundTag) {
        query.tags = foundTag._id;
      } else {
        return res.json([]);
      }
    }

    let postQuery = Post.find(query)
      .sort({ createdAt: -1 })
      .populate('author', 'name avatarUrl bio')
      .populate('tags', 'name slug');

    if (page && limit) {
      const pageNum = parseInt(page, 10) || 1;
      const limitNum = parseInt(limit, 10) || 10;
      postQuery = postQuery.skip((pageNum - 1) * limitNum).limit(limitNum);
    }

    let posts = await postQuery;
    if (req.query.sort === 'trending') {
      posts = posts.sort((a, b) => (b.likes?.length || 0) - (a.likes?.length || 0));
    }
    return res.json(posts);
  } catch (error) {
    next(error);
  }
};

// @desc    Get all posts (draft + published) for current user
// @route   GET /api/posts/mine
// @access  Private
const getMyPosts = async (req, res, next) => {
  try {
    const posts = await Post.find({ author: req.user._id })
      .sort({ createdAt: -1 })
      .populate('author', 'name avatarUrl')
      .populate('tags', 'name slug');

    return res.json(posts);
  } catch (error) {
    next(error);
  }
};

// @desc    Get single post by slug
// @route   GET /api/posts/:slug
// @access  Public (Draft visible only to author)
const getPostBySlug = async (req, res, next) => {
  try {
    const post = await Post.findOne({ slug: req.params.slug.toLowerCase() })
      .populate('author', 'name avatarUrl bio')
      .populate('tags', 'name slug');

    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    // If draft, only author can view
    if (post.status === 'draft') {
      if (!req.user || req.user._id.toString() !== post.author._id.toString()) {
        return res.status(404).json({ message: 'Post not found' });
      }
    }

    return res.json(post);
  } catch (error) {
    next(error);
  }
};

// @desc    Get post by ID for editor
// @route   GET /api/posts/id/:id
// @access  Private (Owner only)
const getPostById = async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id)
      .populate('author', 'name avatarUrl')
      .populate('tags', 'name slug');

    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    if (post.author._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to access this post' });
    }

    return res.json(post);
  } catch (error) {
    next(error);
  }
};

// @desc    Create new post
// @route   POST /api/posts
// @access  Private
const createPost = async (req, res, next) => {
  try {
    const { title, content, tags, coverImage, status, excerpt } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ message: 'Title is required' });
    }

    if (!content || !content.trim()) {
      return res.status(400).json({ message: 'Content is required' });
    }

    const slug = await generateUniqueSlug(Post, title.trim());
    const resolvedTags = await resolveTagIds(tags);

    const post = await Post.create({
      title: title.trim(),
      slug,
      content,
      excerpt: excerpt || '',
      coverImage: coverImage || '',
      status: status === 'published' ? 'published' : 'draft',
      author: req.user._id,
      tags: resolvedTags
    });

    const populatedPost = await Post.findById(post._id)
      .populate('author', 'name avatarUrl bio')
      .populate('tags', 'name slug');

    // Real-time broadcast when an article is published
    if (req.io && post.status === 'published') {
      req.io.emit('feed:new_post', populatedPost);
      recordActivity(req.io, {
        type: 'article_published',
        user: req.user._id,
        post: post._id,
        text: `published "${post.title}"`
      });
    }

    return res.status(201).json(populatedPost);
  } catch (error) {
    next(error);
  }
};

// @desc    Update post
// @route   PUT /api/posts/:id
// @access  Private (Owner only)
const updatePost = async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    if (post.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to edit this post' });
    }

    const { title, content, tags, coverImage, status, excerpt } = req.body;
    const wasPublishedBefore = post.status === 'published';

    if (title && title.trim() && title.trim() !== post.title) {
      post.title = title.trim();
      post.slug = await generateUniqueSlug(Post, title.trim(), post._id);
    }

    if (content !== undefined) {
      post.content = content;
    }

    if (excerpt !== undefined) {
      post.excerpt = excerpt;
    }

    if (coverImage !== undefined) {
      post.coverImage = coverImage;
    }

    if (status !== undefined) {
      post.status = status === 'published' ? 'published' : 'draft';
    }

    if (tags !== undefined) {
      post.tags = await resolveTagIds(tags);
    }

    await post.save();

    const updatedPost = await Post.findById(post._id)
      .populate('author', 'name avatarUrl bio')
      .populate('tags', 'name slug');

    // Real-time broadcast if newly published
    if (req.io && post.status === 'published' && !wasPublishedBefore) {
      req.io.emit('feed:new_post', updatedPost);
      recordActivity(req.io, {
        type: 'article_published',
        user: req.user._id,
        post: post._id,
        text: `published "${post.title}"`
      });
    }

    return res.json(updatedPost);
  } catch (error) {
    next(error);
  }
};

// @desc    Delete post
// @route   DELETE /api/posts/:id
// @access  Private (Owner only)
const deletePost = async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    if (post.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to delete this post' });
    }

    const postId = post._id.toString();
    await post.deleteOne();

    if (req.io) {
      req.io.emit('feed:post_deleted', { postId });
    }

    return res.json({ message: 'Post removed' });
  } catch (error) {
    next(error);
  }
};

// @desc    Toggle like / reaction on a post
// @route   POST /api/posts/:id/like
// @access  Private
const toggleLikePost = async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    const userId = req.user._id.toString();
    const existingIndex = (post.likes || []).findIndex((id) => id.toString() === userId);
    let hasLiked = false;

    if (existingIndex > -1) {
      post.likes.splice(existingIndex, 1);
      hasLiked = false;
    } else {
      if (!post.likes) post.likes = [];
      post.likes.push(req.user._id);
      hasLiked = true;

      // Real-time notification if liked by someone else
      if (post.author.toString() !== userId) {
        try {
          const Notification = require('../models/Notification');
          const notification = await Notification.create({
            recipient: post.author,
            sender: req.user._id,
            type: 'like',
            post: post._id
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
    }

    await post.save();
    const likesCount = post.likes.length;

    // Real-time broadcast to all readers of this post
    if (req.io) {
      req.io.to(`post:${post._id}`).emit('post:liked', {
        postId: post._id,
        likesCount,
        userId: req.user._id,
        hasLiked
      });

      if (hasLiked) {
        recordActivity(req.io, {
          type: 'article_liked',
          user: req.user._id,
          post: post._id,
          text: `liked "${post.title}"`
        });
      }
    }

    return res.json({ likesCount, hasLiked });
  } catch (error) {
    next(error);
  }
};

// @desc    Toggle bookmark on a post
// @route   POST /api/posts/:id/bookmark
// @access  Private
const toggleBookmarkPost = async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    const user = await User.findById(req.user._id);
    const postIdStr = post._id.toString();
    const existingIndex = (user.bookmarks || []).findIndex(
      (id) => id.toString() === postIdStr
    );
    let isBookmarked = false;

    if (existingIndex > -1) {
      user.bookmarks.splice(existingIndex, 1);
      isBookmarked = false;
    } else {
      if (!user.bookmarks) user.bookmarks = [];
      user.bookmarks.push(post._id);
      isBookmarked = true;
    }

    await user.save();

    if (req.io && isBookmarked) {
      recordActivity(req.io, {
        type: 'article_bookmarked',
        user: req.user._id,
        post: post._id,
        text: `bookmarked "${post.title}"`
      });
    }

    return res.json({ isBookmarked, bookmarksCount: user.bookmarks.length });
  } catch (error) {
    next(error);
  }
};

// @desc    Get user's bookmarked posts
// @route   GET /api/posts/bookmarked
// @access  Private
const getBookmarkedPosts = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).populate({
      path: 'bookmarks',
      match: { status: 'published' },
      populate: [
        { path: 'author', select: 'name avatarUrl bio' },
        { path: 'tags', select: 'name slug' }
      ]
    });

    const bookmarkedPosts = (user.bookmarks || []).filter(Boolean);
    return res.json(bookmarkedPosts);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getPosts,
  getMyPosts,
  getPostBySlug,
  getPostById,
  createPost,
  updatePost,
  deletePost,
  toggleLikePost,
  toggleBookmarkPost,
  getBookmarkedPosts
};
