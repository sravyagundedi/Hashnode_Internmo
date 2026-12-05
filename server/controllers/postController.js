const Post = require('../models/Post');
const Tag = require('../models/Tag');
const User = require('../models/User');
const Comment = require('../models/Comment');
const Notification = require('../models/Notification');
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

// Attach commentsCount to an array of post documents
const attachCommentsCount = async (posts) => {
  if (!posts || posts.length === 0) return [];
  const postIds = posts.map((p) => p._id);
  const counts = await Comment.aggregate([
    { $match: { post: { $in: postIds } } },
    { $group: { _id: '$post', count: { $sum: 1 } } }
  ]);
  const countMap = new Map(counts.map((c) => [c._id.toString(), c.count]));
  return posts.map((p) => {
    const obj = typeof p.toObject === 'function' ? p.toObject({ virtuals: true }) : p;
    return {
      ...obj,
      commentsCount: countMap.get(obj._id.toString()) || 0
    };
  });
};

// @desc    Get published posts (public, search, filter by tag, following, sort, pagination)
// @route   GET /api/posts
// @access  Public (optionalAuth for following feed)
const getPosts = async (req, res, next) => {
  try {
    const { search, tag, page, limit, sort, following, meta } = req.query;
    const query = { status: 'published' };

    // Filter to followed authors if requested
    if (following === 'true') {
      if (!req.user) {
        return res.status(401).json({ message: 'Please log in to view your following feed' });
      }
      const followedIds = req.user.following || [];
      if (followedIds.length === 0) {
        return meta === 'true'
          ? res.json({ posts: [], total: 0, page: 1, totalPages: 1, hasMore: false })
          : res.json([]);
      }
      query.author = { $in: followedIds };
    }

    // Search by title (case-insensitive)
    if (search && search.trim()) {
      const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      query.title = { $regex: escaped, $options: 'i' };
    }

    // Filter by tag slug
    if (tag && tag.trim()) {
      const foundTag = await Tag.findOne({ slug: tag.trim().toLowerCase() });
      if (foundTag) {
        query.tags = foundTag._id;
      } else {
        return meta === 'true'
          ? res.json({ posts: [], total: 0, page: 1, totalPages: 1, hasMore: false })
          : res.json([]);
      }
    }

    const total = await Post.countDocuments(query);

    let sortStage = { createdAt: -1 };
    if (sort === 'popular') {
      sortStage = { views: -1, createdAt: -1 };
    }

    let postQuery = Post.find(query)
      .sort(sortStage)
      .populate('author', 'name avatarUrl bio')
      .populate('tags', 'name slug');

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = limit ? Math.min(50, Math.max(1, parseInt(limit, 10) || 10)) : null;

    if (sort !== 'trending' && limitNum) {
      postQuery = postQuery.skip((pageNum - 1) * limitNum).limit(limitNum);
    }

    let posts = await postQuery;

    if (sort === 'trending') {
      // Rank by likes weight + views weight
      posts = posts.sort((a, b) => {
        const scoreA = (a.likes?.length || 0) * 5 + (a.views || 0);
        const scoreB = (b.likes?.length || 0) * 5 + (b.views || 0);
        if (scoreB !== scoreA) return scoreB - scoreA;
        return new Date(b.createdAt) - new Date(a.createdAt);
      });
      if (limitNum) {
        const start = (pageNum - 1) * limitNum;
        posts = posts.slice(start, start + limitNum);
      }
    }

    const enrichedPosts = await attachCommentsCount(posts);

    if (meta === 'true') {
      const effectiveLimit = limitNum || total || 10;
      const totalPages = Math.max(1, Math.ceil(total / effectiveLimit));
      return res.json({
        posts: enrichedPosts,
        total,
        page: pageNum,
        totalPages,
        hasMore: pageNum < totalPages
      });
    }

    return res.json(enrichedPosts);
  } catch (error) {
    next(error);
  }
};

// @desc    Global search across published articles, tags, and developers
// @route   GET /api/posts/search/global?q=
// @access  Public
const globalSearch = async (req, res, next) => {
  try {
    const q = (req.query.q || '').trim();
    if (!q) {
      return res.json({ posts: [], tags: [], users: [] });
    }

    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = { $regex: escaped, $options: 'i' };

    const [posts, tags, users] = await Promise.all([
      Post.find({
        status: 'published',
        $or: [{ title: regex }, { excerpt: regex }, { series: regex }]
      })
        .sort({ views: -1, createdAt: -1 })
        .limit(6)
        .select('title slug excerpt views createdAt author')
        .populate('author', 'name avatarUrl'),
      Tag.find({ name: regex }).limit(6).select('name slug'),
      User.find({ $or: [{ name: regex }, { bio: regex }] })
        .limit(5)
        .select('name bio avatarUrl')
    ]);

    return res.json({ posts, tags, users });
  } catch (error) {
    next(error);
  }
};

// @desc    Get author analytics & performance breakdown
// @route   GET /api/posts/analytics
// @access  Private
const getMyAnalytics = async (req, res, next) => {
  try {
    const [posts, currentUser] = await Promise.all([
      Post.find({ author: req.user._id })
        .sort({ createdAt: -1 })
        .populate('tags', 'name slug'),
      User.findById(req.user._id).select('followers following')
    ]);

    const enrichedPosts = await attachCommentsCount(posts);

    const publishedPosts = enrichedPosts.filter((p) => p.status === 'published');
    const draftPosts = enrichedPosts.filter((p) => p.status === 'draft');

    const totalViews = enrichedPosts.reduce((sum, p) => sum + (p.views || 0), 0);
    const totalLikes = enrichedPosts.reduce((sum, p) => sum + (p.likes ? p.likes.length : 0), 0);
    const totalComments = enrichedPosts.reduce((sum, p) => sum + (p.commentsCount || 0), 0);

    const topPosts = [...publishedPosts]
      .sort((a, b) => (b.views || 0) - (a.views || 0))
      .slice(0, 6)
      .map((p) => ({
        _id: p._id,
        title: p.title,
        slug: p.slug,
        views: p.views || 0,
        likesCount: p.likes ? p.likes.length : 0,
        commentsCount: p.commentsCount || 0,
        createdAt: p.createdAt
      }));

    return res.json({
      summary: {
        totalArticles: enrichedPosts.length,
        publishedCount: publishedPosts.length,
        draftCount: draftPosts.length,
        totalViews,
        totalLikes,
        totalComments,
        followersCount: (currentUser?.followers || []).length,
        followingCount: (currentUser?.following || []).length
      },
      topPosts
    });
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

    const enrichedPosts = await attachCommentsCount(posts);
    return res.json(enrichedPosts);
  } catch (error) {
    next(error);
  }
};

// @desc    Get related published posts for an article
// @route   GET /api/posts/:slug/related
// @access  Public
const getRelatedPosts = async (req, res, next) => {
  try {
    const post = await Post.findOne({ slug: req.params.slug.toLowerCase(), status: 'published' });
    if (!post) {
      return res.json([]);
    }

    const related = await Post.find({
      _id: { $ne: post._id },
      status: 'published',
      $or: [{ tags: { $in: post.tags || [] } }, { author: post.author }]
    })
      .sort({ views: -1, createdAt: -1 })
      .limit(3)
      .populate('author', 'name avatarUrl')
      .populate('tags', 'name slug');

    const enriched = await attachCommentsCount(related);
    return res.json(enriched);
  } catch (error) {
    next(error);
  }
};

// @desc    Get single post by slug (increments views on published posts)
// @route   GET /api/posts/:slug
// @access  Public (Draft visible only to author)
const getPostBySlug = async (req, res, next) => {
  try {
    const post = await Post.findOne({ slug: req.params.slug.toLowerCase() })
      .populate('author', 'name avatarUrl bio followers websiteUrl githubUrl twitterUrl techStack')
      .populate('tags', 'name slug');

    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    // If draft, only author can view
    if (post.status === 'draft') {
      if (!req.user || req.user._id.toString() !== post.author._id.toString()) {
        return res.status(404).json({ message: 'Post not found' });
      }
    } else if (req.query.noView !== 'true') {
      // Increment views for published article
      post.views = (post.views || 0) + 1;
      await Post.updateOne({ _id: post._id }, { $inc: { views: 1 } });

      if (req.io) {
        req.io.to(`post:${post._id}`).emit('post:viewed', {
          postId: post._id.toString(),
          views: post.views
        });
      }
    }

    const [commentsCount] = await Promise.all([
      Comment.countDocuments({ post: post._id })
    ]);

    const postObj = post.toObject({ virtuals: true });
    if (postObj.author) {
      const followersArr = postObj.author.followers || [];
      postObj.author.followersCount = followersArr.length;
      postObj.author.isFollowing = Boolean(
        req.user && followersArr.some((fid) => fid.toString() === req.user._id.toString())
      );
      delete postObj.author.followers;
    }

    return res.json({
      ...postObj,
      commentsCount
    });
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
    const { title, content, tags, coverImage, status, excerpt, series } = req.body;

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
      series: series ? series.trim() : '',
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

    const { title, content, tags, coverImage, status, excerpt, series } = req.body;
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

    if (series !== undefined) {
      post.series = series ? series.trim() : '';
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
    await Promise.all([
      post.deleteOne(),
      Comment.deleteMany({ post: post._id })
    ]);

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
    const enriched = await attachCommentsCount(bookmarkedPosts);
    return res.json(enriched);
  } catch (error) {
    next(error);
  }
};

module.exports = {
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
};
