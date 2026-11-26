const Tag = require('../models/Tag');
const Post = require('../models/Post');

// @desc    Get all tags with count of PUBLISHED posts
// @route   GET /api/tags
// @access  Public
const getTags = async (req, res, next) => {
  try {
    const tags = await Tag.aggregate([
      {
        $lookup: {
          from: 'posts',
          let: { tagId: '$_id' },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $in: ['$$tagId', '$tags'] },
                    { $eq: ['$status', 'published'] }
                  ]
                }
              }
            }
          ],
          as: 'publishedPosts'
        }
      },
      {
        $project: {
          _id: 1,
          name: 1,
          slug: 1,
          postCount: { $size: '$publishedPosts' }
        }
      },
      {
        $sort: { postCount: -1, name: 1 }
      }
    ]);

    return res.json(tags);
  } catch (error) {
    next(error);
  }
};

// @desc    Get published posts under a specific tag
// @route   GET /api/tags/:slug/posts
// @access  Public
const getPostsByTag = async (req, res, next) => {
  try {
    const { slug } = req.params;
    const tag = await Tag.findOne({ slug: slug.toLowerCase() });

    if (!tag) {
      return res.status(404).json({ message: 'Tag not found' });
    }

    const posts = await Post.find({
      tags: tag._id,
      status: 'published'
    })
      .sort({ createdAt: -1 })
      .populate('author', 'name avatarUrl')
      .populate('tags', 'name slug');

    return res.json({
      tag,
      posts
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getTags,
  getPostsByTag
};
