const Post = require('../models/Post');
const Tag = require('../models/Tag');
const { slugify, generateUniqueSlug } = require('../utils/slugify');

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
        // Already an ID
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

  // Deduplicate
  return [...new Set(tagIds.map((id) => id.toString()))];
};

// @desc    Get published posts (public, search, filter by tag)
// @route   GET /api/posts
// @access  Public
const getPosts = async (req, res, next) => {
  try {
    const { search, tag } = req.query;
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
        // Tag doesn't exist, return empty result
        return res.json([]);
      }
    }

    const posts = await Post.find(query)
      .sort({ createdAt: -1 })
      .populate('author', 'name avatarUrl bio')
      .populate('tags', 'name slug');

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
      .populate('author', 'name avatarUrl')
      .populate('tags', 'name slug');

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

    // Regenerate slug ONLY if title actually changes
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
      .populate('author', 'name avatarUrl')
      .populate('tags', 'name slug');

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

    await post.deleteOne();

    return res.json({ message: 'Post removed' });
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
  deletePost
};
