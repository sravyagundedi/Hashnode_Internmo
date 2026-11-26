import React from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Clock, Heart } from 'lucide-react';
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
        </div>

        {/* Title */}
        <h2 className="post-card-title">
          <Link to={`/post/${post.slug}`}>{post.title}</Link>
        </h2>

        {/* Excerpt */}
        {post.excerpt && <p className="post-card-excerpt">{post.excerpt}</p>}

        {/* Bottom footer with tags and likes */}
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

          {likesCount > 0 && (
            <div className="post-card-reactions">
              <span className="card-likes-count">
                <Heart size={14} className="fill-heart icon-mr" />
                {likesCount}
              </span>
            </div>
          )}
        </div>
      </div>
    </article>
  );
};

export default PostCard;
