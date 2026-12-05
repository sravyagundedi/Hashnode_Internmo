import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Link } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { useAuth } from '../../hooks/useAuth';
import { useSocket } from '../../hooks/useSocket';
import api from '../../api/axios';
import { MessageSquare, Trash2, Send, CornerDownRight, Heart, Reply, X } from 'lucide-react';
import toast from 'react-hot-toast';

const CommentNode = ({
  comment,
  repliesByParent,
  user,
  postAuthorId,
  isAuthenticated,
  replyingTo,
  setReplyingTo,
  replyContent,
  setReplyContent,
  isSubmittingReply,
  onReplySubmit,
  onLike,
  onDelete,
  depth = 0
}) => {
  const [avatarError, setAvatarError] = useState(false);
  const author = comment.author || {};
  const isCommentAuthor = user && (user._id === author._id || user._id === author);
  const isPostAuthor = user && user._id === postAuthorId;
  const canDelete = isCommentAuthor || isPostAuthor;

  const likes = comment.likes || [];
  const likesCount = likes.length;
  const hasLiked = Boolean(
    user?._id && likes.some((id) => (id._id || id).toString() === user._id.toString())
  );

  const childReplies = repliesByParent.get(comment._id) || [];
  const isReplyingHere = replyingTo === comment._id;

  return (
    <div className={`comment-thread-node ${depth > 0 ? 'comment-reply-node' : ''}`}>
      <div className="comment-item">
        <div className="comment-avatar">
          {author.avatarUrl && !avatarError ? (
            <img
              src={author.avatarUrl}
              alt={author.name}
              onError={() => setAvatarError(true)}
            />
          ) : (
            <div className="comment-avatar-placeholder">
              {(author.name || 'A').charAt(0).toUpperCase()}
            </div>
          )}
        </div>

        <div className="comment-body">
          <div className="comment-meta">
            <div className="comment-author-name-group">
              <Link to={`/profile/${author._id || ''}`} className="comment-author-name">
                {author.name || 'Developer'}
              </Link>
              {author._id === postAuthorId && <span className="author-badge">Author</span>}
            </div>
            <div className="comment-actions">
              <span className="comment-date">
                {new Date(comment.createdAt).toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit'
                })}
              </span>
              {canDelete && (
                <button
                  onClick={() => onDelete(comment._id)}
                  className="comment-delete-btn"
                  title="Delete comment"
                  aria-label="Delete comment"
                >
                  <Trash2 size={14} />
                </button>
              )}
            </div>
          </div>

          <div className="comment-text comment-markdown">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{comment.content}</ReactMarkdown>
          </div>

          <div className="comment-toolbar">
            <button
              type="button"
              onClick={() => onLike(comment._id)}
              className={`comment-action-pill ${hasLiked ? 'liked' : ''}`}
              aria-label={hasLiked ? 'Unlike comment' : 'Like comment'}
            >
              <Heart size={13} className={hasLiked ? 'fill-current' : ''} />
              <span>{likesCount > 0 ? likesCount : 'Like'}</span>
            </button>

            {isAuthenticated && depth < 3 && (
              <button
                type="button"
                onClick={() => {
                  if (isReplyingHere) {
                    setReplyingTo(null);
                    setReplyContent('');
                  } else {
                    setReplyingTo(comment._id);
                    setReplyContent('');
                  }
                }}
                className="comment-action-pill"
              >
                <Reply size={13} />
                <span>{isReplyingHere ? 'Cancel' : 'Reply'}</span>
              </button>
            )}
          </div>

          {isReplyingHere && (
            <form
              onSubmit={(e) => onReplySubmit(e, comment._id)}
              className="comment-reply-form"
            >
              <textarea
                className="comment-textarea comment-reply-textarea"
                placeholder={`Reply to ${author.name || 'developer'}...`}
                value={replyContent}
                onChange={(e) => setReplyContent(e.target.value)}
                rows={2}
                maxLength={1000}
                autoFocus
              />
              <div className="comment-reply-actions">
                <button
                  type="button"
                  onClick={() => {
                    setReplyingTo(null);
                    setReplyContent('');
                  }}
                  className="btn btn-ghost btn-sm"
                >
                  <X size={14} className="icon-mr" />
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary btn-sm"
                  disabled={isSubmittingReply || !replyContent.trim()}
                >
                  <Send size={13} className="icon-mr" />
                  {isSubmittingReply ? 'Replying...' : 'Reply'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>

      {childReplies.length > 0 && (
        <div className="comment-replies-list">
          {childReplies.map((reply) => (
            <CommentNode
              key={reply._id}
              comment={reply}
              repliesByParent={repliesByParent}
              user={user}
              postAuthorId={postAuthorId}
              isAuthenticated={isAuthenticated}
              replyingTo={replyingTo}
              setReplyingTo={setReplyingTo}
              replyContent={replyContent}
              setReplyContent={setReplyContent}
              isSubmittingReply={isSubmittingReply}
              onReplySubmit={onReplySubmit}
              onLike={onLike}
              onDelete={onDelete}
              depth={depth + 1}
            />
          ))}
        </div>
      )}
    </div>
  );
};

const CommentSection = ({ postId, postAuthorId }) => {
  const { user, status } = useAuth();
  const { socket } = useSocket();

  const [comments, setComments] = useState([]);
  const [content, setContent] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [typingUser, setTypingUser] = useState(null);

  // Reply state
  const [replyingTo, setReplyingTo] = useState(null);
  const [replyContent, setReplyContent] = useState('');
  const [isSubmittingReply, setIsSubmittingReply] = useState(false);

  const typingTimeoutRef = useRef(null);

  // Fetch initial comments
  useEffect(() => {
    let isMounted = true;
    const fetchComments = async () => {
      try {
        const { data } = await api.get(`/posts/${postId}/comments`);
        if (isMounted) {
          setComments(data);
        }
      } catch (err) {
        console.error('Failed to load comments:', err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    fetchComments();
    return () => {
      isMounted = false;
    };
  }, [postId]);

  // Real-time socket event listeners for comments, likes, deletions, and typing
  useEffect(() => {
    if (!socket || !postId) return;

    const handleNewComment = (newComment) => {
      if (newComment.post === postId || newComment.post?._id === postId) {
        setComments((prev) => {
          if (prev.some((c) => c._id === newComment._id)) return prev;
          return [...prev, newComment];
        });
      }
    };

    const handleLikedComment = ({ commentId, likes }) => {
      setComments((prev) =>
        prev.map((c) => (c._id === commentId ? { ...c, likes } : c))
      );
    };

    const handleDeletedComment = ({ commentId, deletedIds }) => {
      const removedSet = new Set(deletedIds && deletedIds.length > 0 ? deletedIds : [commentId]);
      setComments((prev) => prev.filter((c) => !removedSet.has(c._id)));
    };

    const handleTypingUser = ({ postId: pId, userName }) => {
      if (pId === postId) {
        setTypingUser(userName);
      }
    };

    const handleStopTyping = ({ postId: pId }) => {
      if (pId === postId) {
        setTypingUser(null);
      }
    };

    socket.on('comment:new', handleNewComment);
    socket.on('comment:liked', handleLikedComment);
    socket.on('comment:deleted', handleDeletedComment);
    socket.on('typing:user', handleTypingUser);
    socket.on('typing:stop', handleStopTyping);

    return () => {
      socket.off('comment:new', handleNewComment);
      socket.off('comment:liked', handleLikedComment);
      socket.off('comment:deleted', handleDeletedComment);
      socket.off('typing:user', handleTypingUser);
      socket.off('typing:stop', handleStopTyping);
    };
  }, [socket, postId]);

  const { rootComments, repliesByParent } = useMemo(() => {
    const roots = [];
    const map = new Map();
    for (const c of comments) {
      if (c.parentComment) {
        const parentId = typeof c.parentComment === 'object' ? c.parentComment._id : c.parentComment;
        if (!map.has(parentId)) map.set(parentId, []);
        map.get(parentId).push(c);
      } else {
        roots.push(c);
      }
    }
    return { rootComments: roots, repliesByParent: map };
  }, [comments]);

  const handleInputChange = (e) => {
    const val = e.target.value;
    setContent(val);

    if (socket && user?.name) {
      socket.emit('typing:start', { postId, userName: user.name });

      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = setTimeout(() => {
        socket.emit('typing:stop', { postId });
      }, 1500);
    }
  };

  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    if (!content.trim()) return;

    if (socket) {
      socket.emit('typing:stop', { postId });
    }

    setIsSubmitting(true);
    try {
      const { data } = await api.post(`/posts/${postId}/comments`, {
        content: content.trim()
      });
      setComments((prev) => {
        if (prev.some((c) => c._id === data._id)) return prev;
        return [...prev, data];
      });
      setContent('');
      toast.success('Comment posted!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to post comment');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReplySubmit = async (e, parentCommentId) => {
    e.preventDefault();
    if (!replyContent.trim()) return;

    setIsSubmittingReply(true);
    try {
      const { data } = await api.post(`/posts/${postId}/comments`, {
        content: replyContent.trim(),
        parentComment: parentCommentId
      });
      setComments((prev) => {
        if (prev.some((c) => c._id === data._id)) return prev;
        return [...prev, data];
      });
      setReplyContent('');
      setReplyingTo(null);
      toast.success('Reply posted!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to post reply');
    } finally {
      setIsSubmittingReply(false);
    }
  };

  const handleLikeComment = async (commentId) => {
    if (status !== 'authenticated') {
      toast.error('Please log in to like comments');
      return;
    }
    try {
      const { data } = await api.post(`/comments/${commentId}/like`);
      setComments((prev) =>
        prev.map((c) => (c._id === commentId ? { ...c, likes: data.likes } : c))
      );
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to like comment');
    }
  };

  const handleKeyDown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      handleSubmit();
    }
  };

  const handleDelete = async (commentId) => {
    try {
      const { data } = await api.delete(`/comments/${commentId}`);
      const removedSet = new Set(
        data.deletedIds && data.deletedIds.length > 0 ? data.deletedIds : [commentId]
      );
      setComments((prev) => prev.filter((c) => !removedSet.has(c._id)));
      toast.success('Comment removed');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete comment');
    }
  };

  const isAuthenticated = status === 'authenticated' && user;

  return (
    <section className="comments-section" id="comments">
      <div className="comments-header">
        <h3 className="comments-title">
          <MessageSquare size={20} className="icon-mr" />
          Discussion ({comments.length})
        </h3>
        {typingUser && (
          <span className="live-typing-indicator">
            <span className="typing-dots">
              <span></span><span></span><span></span>
            </span>
            <em>{typingUser} is typing a comment...</em>
          </span>
        )}
      </div>

      {/* New Comment Input Form */}
      {isAuthenticated ? (
        <form onSubmit={handleSubmit} className="comment-form">
          <div className="comment-input-wrapper">
            <textarea
              className="comment-textarea"
              placeholder="What are your thoughts on this article? Markdown formatting supported. (Ctrl+Enter to post)"
              value={content}
              onChange={handleInputChange}
              onKeyDown={handleKeyDown}
              rows={3}
              maxLength={1000}
            />
            <div className="comment-form-footer">
              <span className="char-counter">{content.length} / 1000</span>
              <button
                type="submit"
                className="btn btn-primary btn-sm"
                disabled={isSubmitting || !content.trim()}
              >
                <Send size={14} className="icon-mr" />
                {isSubmitting ? 'Posting...' : 'Comment'}
              </button>
            </div>
          </div>
        </form>
      ) : (
        <div className="comment-login-prompt">
          <p>
            <Link to="/login" className="prompt-link">
              Log in
            </Link>{' '}
            or{' '}
            <Link to="/register" className="prompt-link">
              sign up
            </Link>{' '}
            to participate in the discussion.
          </p>
        </div>
      )}

      {/* Threaded Comments List */}
      <div className="comments-list">
        {isLoading && <p className="comments-loading">Loading discussion...</p>}

        {!isLoading && comments.length === 0 && (
          <div className="empty-comments">
            <CornerDownRight size={28} className="empty-comments-icon" />
            <p>No comments yet. Be the first to share your perspective!</p>
          </div>
        )}

        {rootComments.map((comment) => (
          <CommentNode
            key={comment._id}
            comment={comment}
            repliesByParent={repliesByParent}
            user={user}
            postAuthorId={postAuthorId}
            isAuthenticated={isAuthenticated}
            replyingTo={replyingTo}
            setReplyingTo={setReplyingTo}
            replyContent={replyContent}
            setReplyContent={setReplyContent}
            isSubmittingReply={isSubmittingReply}
            onReplySubmit={handleReplySubmit}
            onLike={handleLikeComment}
            onDelete={handleDelete}
            depth={0}
          />
        ))}
      </div>
    </section>
  );
};

export default CommentSection;
