const mongoose = require('mongoose');

const stripMarkdown = (markdown) => {
  if (!markdown) return '';
  return markdown
    .replace(/!\[.*?\]\(.*?\)/g, '') // remove images
    .replace(/\[(.*?)\]\(.*?\)/g, '$1') // replace links with link text
    .replace(/#{1,6}\s+/g, '') // remove headings
    .replace(/(\*\*|__)(.*?)\1/g, '$2') // bold
    .replace(/(\*|_)(.*?)\1/g, '$2') // italic
    .replace(/`{3}[\s\S]*?`{3}/g, '') // code blocks
    .replace(/`(.+?)`/g, '$1') // inline code
    .replace(/>\s+/g, '') // blockquotes
    .replace(/[-*+]\s+/g, '') // list bullets
    .replace(/\n+/g, ' ') // collapse newlines
    .trim();
};

const postSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Post title is required'],
      trim: true
    },
    slug: {
      type: String,
      required: [true, 'Post slug is required'],
      unique: true,
      trim: true,
      lowercase: true
    },
    content: {
      type: String,
      required: [true, 'Post content is required']
    },
    excerpt: {
      type: String,
      maxlength: [250, 'Excerpt cannot exceed 250 characters'],
      default: ''
    },
    coverImage: {
      type: String,
      default: ''
    },
    status: {
      type: String,
      enum: ['draft', 'published'],
      default: 'draft'
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Post author is required']
    },
    tags: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Tag'
      }
    ]
  },
  {
    timestamps: true
  }
);

// Auto-generate excerpt if not provided or empty
postSchema.pre('validate', function (next) {
  if (!this.excerpt && this.content) {
    const plain = stripMarkdown(this.content);
    this.excerpt = plain.length > 240 ? plain.substring(0, 237) + '...' : plain;
  }
  next();
});

module.exports = mongoose.model('Post', postSchema);
