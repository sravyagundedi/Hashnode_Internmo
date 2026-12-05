import React, { useState, useEffect, useMemo } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useSocket } from '../hooks/useSocket';
import api from '../api/axios';
import MarkdownPreview, { extractHeadings } from '../components/editor/MarkdownPreview';
import TableOfContents from '../components/post/TableOfContents';
import TagPill from '../components/post/TagPill';
import CommentSection from '../components/post/CommentSection';
import PostCard from '../components/post/PostCard';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';
import ConfirmModal from '../components/common/ConfirmModal';
import {
  Calendar,
  Clock,
  Edit3,
  Trash2,
  ArrowLeft,
  Heart,
  Bookmark,
  Share2,
  MessageSquare,
  Users,
  Eye,
  UserPlus,
  UserCheck,
  Layers
} from 'lucide-react';
import toast from 'react-hot-toast';

const calculateReadingTime = (content) => {
  if (!content) return '1 min read';
  const words = content.trim().split(/\s+/).length;
  const minutes = Math.ceil(words / 200);
  return `${minutes} min read`;
};

const formatDate = (dateString) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric'
  });
};

const PostDetail = () => {
  const { slug } = useParams();
  const { user, status } = useAuth();
  const { socket } = useSocket();
  const navigate = useNavigate();

  const [post, setPost] = useState(null);
  const [relatedPosts, setRelatedPosts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // Real-time metrics
  const [likesCount, setLikesCount] = useState(0);
  const [hasLiked, setHasLiked] = useState(false);
  const [viewsCount, setViewsCount] = useState(0);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [activeReaders, setActiveReaders] = useState(1);
  const [isFollowingAuthor, setIsFollowingAuthor] = useState(false);
  const [authorFollowersCount, setAuthorFollowersCount] = useState(0);
  const [isFollowLoading, setIsFollowLoading] = useState(false);
  const [isLiking, setIsLiking] = useState(false);
  const [isBookmarking, setIsBookmarking] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);

  // Modal
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Reading progress scroll tracker
  useEffect(() => {
    const handleScroll = () => {
      const totalHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (totalHeight > 0) {
        const progress = Math.min(100, Math.max(0, (window.scrollY / totalHeight) * 100));
        setScrollProgress(progress);
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    let isMounted = true;
    const fetchPost = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const { data } = await api.get(`/posts/${slug}`);
        if (isMounted) {
          setPost(data);
          const initialLikes = data.likes || [];
          setLikesCount(initialLikes.length);
          setViewsCount(data.views || 0);
          setIsFollowingAuthor(Boolean(data.author?.isFollowing));
          setAuthorFollowersCount(data.author?.followersCount || 0);

          if (user?._id) {
            setHasLiked(
              initialLikes.some(
                (likeId) =>
                  (likeId._id ? likeId._id.toString() : likeId.toString()) === user._id.toString()
              )
            );
          }
        }

        // Fetch related articles non-blockingly
        api
          .get(`/posts/${slug}/related`)
          .then((res) => {
            if (isMounted) setRelatedPosts(res.data || []);
          })
          .catch(() => {});
      } catch (err) {
        if (isMounted) {
          setError(
            err.response?.status === 404
              ? 'Article not found or you are not authorized to view this draft.'
              : 'Failed to load article.'
          );
        }
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    fetchPost();
    return () => {
      isMounted = false;
    };
  }, [slug, user?._id]);

  // Check if bookmarked
  useEffect(() => {
    if (user?._id && post?._id && status === 'authenticated') {
      const checkBookmark = async () => {
        try {
          const { data } = await api.get('/posts/bookmarked');
          if (Array.isArray(data)) {
            setIsBookmarked(data.some((b) => (b._id || b) === post._id));
          }
        } catch {
          // Non-blocking
        }
      };
      checkBookmark();
    }
  }, [user?._id, post?._id, status]);

  // Real-time socket: active readers, views, and likes
  useEffect(() => {
    if (!socket || !post?._id) return;

    socket.emit('post:join', post._id);

    const handleReadersCount = ({ postId, count }) => {
      if (postId === post._id) {
        setActiveReaders(Math.max(1, count));
      }
    };

    const handlePostLiked = ({ postId, likesCount: newCount, userId, hasLiked: userHasLiked }) => {
      if (postId === post._id) {
        setLikesCount(newCount);
        if (user && user._id.toString() === userId.toString()) {
          setHasLiked(userHasLiked);
        }
      }
    };

    const handlePostViewed = ({ postId, views }) => {
      if (postId === post._id) {
        setViewsCount(views);
      }
    };

    socket.on('readers:count', handleReadersCount);
    socket.on('post:liked', handlePostLiked);
    socket.on('post:viewed', handlePostViewed);

    return () => {
      socket.emit('post:leave', post._id);
      socket.off('readers:count', handleReadersCount);
      socket.off('post:liked', handlePostLiked);
      socket.off('post:viewed', handlePostViewed);
    };
  }, [socket, post?._id, user]);

  const handleToggleLike = async () => {
    if (status !== 'authenticated') {
      toast.error('Please log in to like this article');
      return;
    }
    if (isLiking || !post) return;

    setIsLiking(true);
    const prevHasLiked = hasLiked;
    const prevLikesCount = likesCount;

    setHasLiked(!prevHasLiked);
    setLikesCount(prevHasLiked ? likesCount - 1 : likesCount + 1);

    try {
      const { data } = await api.post(`/posts/${post._id}/like`);
      setLikesCount(data.likesCount);
      setHasLiked(data.hasLiked);
    } catch (err) {
      setHasLiked(prevHasLiked);
      setLikesCount(prevLikesCount);
      toast.error(err.response?.data?.message || 'Failed to update reaction');
    } finally {
      setIsLiking(false);
    }
  };

  const handleToggleBookmark = async () => {
    if (status !== 'authenticated') {
      toast.error('Please log in to bookmark this article');
      return;
    }
    if (isBookmarking || !post) return;

    setIsBookmarking(true);
    try {
      const { data } = await api.post(`/posts/${post._id}/bookmark`);
      setIsBookmarked(data.isBookmarked);
      toast.success(
        data.isBookmarked ? 'Article added to your reading list!' : 'Article removed from bookmarks'
      );
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update bookmark');
    } finally {
      setIsBookmarking(false);
    }
  };

  const handleToggleFollow = async () => {
    if (status !== 'authenticated') {
      toast.error('Please log in to follow authors');
      return;
    }
    if (!post?.author?._id || isFollowLoading) return;

    setIsFollowLoading(true);
    try {
      const { data } = await api.post(`/users/${post.author._id}/follow`);
      setIsFollowingAuthor(data.isFollowing);
      setAuthorFollowersCount(data.followersCount);
      toast.success(
        data.isFollowing
          ? `Following ${post.author.name}`
          : `Unfollowed ${post.author.name}`
      );
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update follow status');
    } finally {
      setIsFollowLoading(false);
    }
  };

  const handleShare = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
      toast.success('Link copied to clipboard!');
    }
  };

  const handleDelete = async () => {
    if (!post) return;
    setIsDeleting(true);
    try {
      await api.delete(`/posts/${post._id}`);
      toast.success('Article deleted successfully');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete article');
      setIsDeleting(false);
      setShowDeleteModal(false);
    }
  };

  const headings = useMemo(() => extractHeadings(post?.content), [post?.content]);

  if (isLoading) {
    return <LoadingSpinner fullPage message="Loading article..." />;
  }

  if (error || !post) {
    return (
      <div className="article-error-page container-narrow">
        <ErrorMessage message={error || 'Article not found'} />
        <div className="text-center mt-4">
          <Link to="/" className="btn btn-secondary">
            <ArrowLeft size={16} className="icon-mr" />
            Back to Feed
          </Link>
        </div>
      </div>
    );
  }

  const isOwner = user && post.author && (user._id === post.author._id || user._id === post.author);
  const author = post.author || {};
  const readingTime = calculateReadingTime(post.content);

  return (
    <>
      {/* Top Reading Progress Bar */}
      <div
        className="reading-progress-bar"
        style={{ width: `${scrollProgress}%` }}
        aria-hidden="true"
      />

      <article className="post-detail-container">
        {/* Back button & live active readers indicator */}
        <div className="post-detail-top-bar">
          <Link to="/" className="back-link">
            <ArrowLeft size={16} className="icon-mr" />
            Back to articles
          </Link>

          {post.status === 'published' && (
            <div className="live-readers-indicator" title="Active readers viewing right now">
              <span className="live-pulse-dot"></span>
              <Users size={14} className="icon-mr" />
              <span>
                {activeReaders} {activeReaders === 1 ? 'developer' : 'developers'} reading now
              </span>
            </div>
          )}
        </div>

        {/* Draft banner if post is draft */}
        {post.status === 'draft' && (
          <div className="draft-alert-banner">
            <span className="badge badge-warning">DRAFT</span>
            <span>This is an unpublished draft. Only you (the author) can view it.</span>
          </div>
        )}

        {/* Cover Image */}
        {post.coverImage && post.coverImage.trim() && (
          <div className="post-detail-cover">
            <img
              src={post.coverImage}
              alt={post.title}
              className="post-detail-cover-img"
              onError={(e) => {
                e.target.parentElement.style.display = 'none';
              }}
            />
          </div>
        )}

        {/* Header */}
        <header className="post-detail-header">
          {post.series && (
            <div className="post-detail-series-pill">
              <Layers size={14} className="icon-mr" />
              <span>Series: {post.series}</span>
            </div>
          )}

          <h1 className="post-detail-title">{post.title}</h1>

          {/* Author & Metadata row */}
          <div className="post-detail-meta-bar">
            <div className="post-detail-author-group">
              <Link to={`/profile/${author._id || ''}`} className="post-detail-author">
                {author.avatarUrl ? (
                  <img
                    src={author.avatarUrl}
                    alt={author.name}
                    className="post-detail-avatar-img"
                  />
                ) : (
                  <div className="post-detail-avatar-placeholder">
                    {(author.name || 'A').charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="post-detail-author-info">
                  <span className="post-detail-author-name">{author.name}</span>
                  {author.bio && <span className="post-detail-author-bio">{author.bio}</span>}
                </div>
              </Link>

              {!isOwner && author._id && (
                <button
                  type="button"
                  onClick={handleToggleFollow}
                  disabled={isFollowLoading}
                  className={`btn btn-sm follow-author-btn ${
                    isFollowingAuthor ? 'btn-secondary following' : 'btn-primary'
                  }`}
                >
                  {isFollowingAuthor ? (
                    <>
                      <UserCheck size={14} className="icon-mr" />
                      Following
                    </>
                  ) : (
                    <>
                      <UserPlus size={14} className="icon-mr" />
                      Follow
                    </>
                  )}
                </button>
              )}
            </div>

            <div className="post-detail-stats">
              <span className="meta-stat">
                <Calendar size={14} className="icon-mr" />
                {formatDate(post.createdAt)}
              </span>
              <span className="meta-stat">
                <Clock size={14} className="icon-mr" />
                {readingTime}
              </span>
              <span className="meta-stat" title="Total views">
                <Eye size={14} className="icon-mr" />
                {viewsCount} {viewsCount === 1 ? 'view' : 'views'}
              </span>
            </div>

            {/* Owner Action Buttons */}
            {isOwner && (
              <div className="post-owner-actions">
                <Link to={`/editor/${post._id}`} className="btn btn-secondary btn-sm">
                  <Edit3 size={15} className="icon-mr" />
                  Edit
                </Link>
                <button
                  onClick={() => setShowDeleteModal(true)}
                  className="btn btn-danger btn-sm"
                  aria-label="Delete article"
                >
                  <Trash2 size={15} className="icon-mr" />
                  Delete
                </button>
              </div>
            )}
          </div>

          {/* Tags */}
          {post.tags && post.tags.length > 0 && (
            <div className="post-detail-tags">
              {post.tags.map((tag) => (
                <TagPill key={tag._id || tag.slug || tag} tag={tag} />
              ))}
            </div>
          )}
        </header>

        {/* Table of Contents (if article has sections) */}
        {headings.length > 1 && <TableOfContents headings={headings} />}

        {/* Article Content with syntax highlighted code and copy button */}
        <main className="post-detail-body">
          <MarkdownPreview content={post.content} />
        </main>

        {/* Floating / Sticky Interactive Reaction Bar */}
        <div className="article-interaction-bar" role="toolbar" aria-label="Article actions">
          <button
            onClick={handleToggleLike}
            className={`interaction-btn like-btn ${hasLiked ? 'liked' : ''}`}
            aria-label={hasLiked ? 'Unlike article' : 'Like article'}
          >
            <Heart size={19} className={`interaction-icon ${hasLiked ? 'fill-current' : ''}`} />
            <span className="interaction-count">{likesCount}</span>
          </button>

          <button
            onClick={handleToggleBookmark}
            className={`interaction-btn bookmark-btn ${isBookmarked ? 'bookmarked' : ''}`}
            aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark article'}
            title={isBookmarked ? 'Saved in reading list' : 'Save to reading list'}
          >
            <Bookmark size={19} className={`interaction-icon ${isBookmarked ? 'fill-current' : ''}`} />
            <span className="interaction-label">{isBookmarked ? 'Saved' : 'Save'}</span>
          </button>

          <a href="#comments" className="interaction-btn comment-jump-btn">
            <MessageSquare size={19} className="interaction-icon" />
            <span>Discussion</span>
          </a>

          <button
            onClick={handleShare}
            className="interaction-btn share-btn"
            title="Share article link"
            aria-label="Share article"
          >
            <Share2 size={18} className="interaction-icon" />
            <span>Share</span>
          </button>
        </div>

        {/* Author Bio Card at footer */}
        {author.name && (
          <section className="post-author-footer-card">
            <div className="author-card-avatar">
              {author.avatarUrl ? (
                <img src={author.avatarUrl} alt={author.name} />
              ) : (
                <div className="author-placeholder-lg">
                  {author.name.charAt(0).toUpperCase()}
                </div>
              )}
            </div>
            <div className="author-card-details">
              <div className="author-card-top-row">
                <div>
                  <h3 className="author-card-name">Written by {author.name}</h3>
                  <span className="author-followers-hint">
                    {authorFollowersCount} {authorFollowersCount === 1 ? 'follower' : 'followers'}
                  </span>
                </div>
                {!isOwner && author._id && (
                  <button
                    type="button"
                    onClick={handleToggleFollow}
                    disabled={isFollowLoading}
                    className={`btn btn-sm ${
                      isFollowingAuthor ? 'btn-secondary' : 'btn-primary'
                    }`}
                  >
                    {isFollowingAuthor ? 'Following' : 'Follow'}
                  </button>
                )}
              </div>
              {author.bio && <p className="author-card-bio">{author.bio}</p>}
              <Link to={`/profile/${author._id || ''}`} className="author-card-link">
                View all articles by {author.name} &rarr;
              </Link>
            </div>
          </section>
        )}

        {/* Real-time Comments & Discussion Section with Nested Replies & Likes */}
        <CommentSection postId={post._id} postAuthorId={author._id} />

        {/* Related Articles Section */}
        {relatedPosts.length > 0 && (
          <section className="related-posts-section">
            <h3 className="related-posts-heading">More Related Engineering Articles</h3>
            <div className="related-posts-grid">
              {relatedPosts.map((rp) => (
                <PostCard key={rp._id} post={rp} />
              ))}
            </div>
          </section>
        )}

        {/* Delete Confirmation Modal */}
        <ConfirmModal
          isOpen={showDeleteModal}
          title="Delete Article"
          message="Are you sure you want to delete this article? This action cannot be reversed."
          confirmText="Delete permanently"
          isLoading={isDeleting}
          onConfirm={handleDelete}
          onCancel={() => setShowDeleteModal(false)}
        />
      </article>
    </>
  );
};

export default PostDetail;
