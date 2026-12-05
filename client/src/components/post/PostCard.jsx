import React from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Clock, Heart, Eye, MessageSquare, Layers } from 'lucide-react';
import TagPill from './TagPill';

// Calculate reading time (~200 words per minute)
const calculateReadingTime = (content) => {
  if (!content) return '1 min read';
  const words = content.trim().split(/\s+/).length;
  const minutes = Math.ceil(words / 200);
  return `${minutes} min read`;
};

// Format date nicely
const formatDate = (dateString) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
};

const PostCard = ({ post }) => {
  if (!post) return null;

  const author = post.author || {};
  const readingTime = calculateReadingTime(post.content);
  const likesCount = post.likes ? post.likes.length : 0;
  const viewsCount = post.views || 0;
  const commentsCount = post.commentsCount || 0;

  return (
    <article className="post-card">
      {post.coverImage && post.coverImage.trim() && (
        <Link to={`/post/${post.slug}`} className="post-card-cover-link" tabIndex={-1}>
          <img
            src={post.coverImage}
            alt={post.title}
            className="post-card-cover-img"
            loading="lazy"
            onError={(e) => {
              e.target.parentElement.style.display = 'none';
            }}
          />
        </Link>
      )}

      <div className="post-card-body">
        {/* Author info & date */}
        <div className="post-card-meta">
          <Link to={`/profile/${author._id || ''}`} className="post-author-info">
            {author.avatarUrl ? (
              <img
                src={author.avatarUrl}
                alt={author.name || 'Author'}
                className="post-author-avatar"
              />
            ) : (
              <div className="post-author-placeholder">
                {(author.name || 'A').charAt(0).toUpperCase()}
              </div>
            )}
            <div className="post-author-text">
              <span className="post-author-name">{author.name || 'Anonymous Developer'}</span>
              <div className="post-date-row">
                <span className="post-date">
                  <Calendar size={13} className="meta-icon" />
                  {formatDate(post.createdAt)}
                </span>
                <span className="meta-separator">•</span>
                <span className="post-reading-time">
                  <Clock size={13} className="meta-icon" />
                  {readingTime}
                </span>
              </div>
            </div>
          </Link>

          {post.series && (
            <span className="post-series-badge" title={`Part of series: ${post.series}`}>
              <Layers size={12} className="icon-mr" />
              {post.series}
            </span>
          )}
        </div>

        {/* Title */}
        <h2 className="post-card-title">
          <Link to={`/post/${post.slug}`}>{post.title}</Link>
        </h2>

        {/* Excerpt */}
        {post.excerpt && <p className="post-card-excerpt">{post.excerpt}</p>}

        {/* Bottom footer with tags and engagement metrics */}
        <div className="post-card-footer">
          {post.tags && post.tags.length > 0 ? (
            <div className="post-card-tags">
              {post.tags.map((tag) => (
                <TagPill key={tag._id || tag.slug || tag} tag={tag} />
              ))}
            </div>
          ) : (
            <div></div>
          )}

          <div className="post-card-reactions">
            <span className="card-metric-pill" title="Article views">
              <Eye size={14} className="icon-mr" />
              {viewsCount}
            </span>
            <Link
              to={`/post/${post.slug}#comments`}
              className="card-metric-pill"
              title="Comments"
            >
              <MessageSquare size={14} className="icon-mr" />
              {commentsCount}
            </Link>
            <span className="card-likes-count" title="Likes">
              <Heart size={14} className={likesCount > 0 ? 'fill-heart icon-mr' : 'icon-mr'} />
              {likesCount}
            </span>
          </div>
        </div>
      </div>
    </article>
  );
};

export default PostCard;
