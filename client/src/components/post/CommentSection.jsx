import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useSocket } from '../../hooks/useSocket';
import api from '../../api/axios';
import { MessageSquare, Trash2, Send, CornerDownRight } from 'lucide-react';
import toast from 'react-hot-toast';

const CommentSection = ({ postId, postAuthorId }) => {
  const { user, status } = useAuth();
  const { socket } = useSocket();

  const [comments, setComments] = useState([]);
  const [content, setContent] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [typingUser, setTypingUser] = useState(null);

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

  // Real-time socket event listeners for comments and typing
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

    const handleDeletedComment = ({ commentId }) => {
      setComments((prev) => prev.filter((c) => c._id !== commentId));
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
    socket.on('comment:deleted', handleDeletedComment);
    socket.on('typing:user', handleTypingUser);
    socket.on('typing:stop', handleStopTyping);

    return () => {
      socket.off('comment:new', handleNewComment);
      socket.off('comment:deleted', handleDeletedComment);
      socket.off('typing:user', handleTypingUser);
      socket.off('typing:stop', handleStopTyping);
    };
  }, [socket, postId]);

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

  const handleKeyDown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      handleSubmit();
    }
  };

  const handleDelete = async (commentId) => {
    try {
      await api.delete(`/comments/${commentId}`);
      setComments((prev) => prev.filter((c) => c._id !== commentId));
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

      {/* Comments List */}
      <div className="comments-list">
        {isLoading && <p className="comments-loading">Loading discussion...</p>}

        {!isLoading && comments.length === 0 && (
          <div className="empty-comments">
            <CornerDownRight size={28} className="empty-comments-icon" />
            <p>No comments yet. Be the first to share your perspective!</p>
          </div>
        )}

        {comments.map((comment) => {
          const author = comment.author || {};
          const isCommentAuthor = user && (user._id === author._id || user._id === author);
          const isPostAuthor = user && (user._id === postAuthorId);
          const canDelete = isCommentAuthor || isPostAuthor;

          return (
            <div key={comment._id} className="comment-item">
              <div className="comment-avatar">
                {author.avatarUrl ? (
                  <img src={author.avatarUrl} alt={author.name} />
                ) : (
                  <div className="comment-avatar-placeholder">
                    {(author.name || 'A').charAt(0).toUpperCase()}
                  </div>
                )}
              </div>

              <div className="comment-body">
                <div className="comment-meta">
                  <div className="comment-author-name-group">
                    <Link
                      to={`/profile/${author._id || ''}`}
                      className="comment-author-name"
                    >
                      {author.name || 'Developer'}
                    </Link>
                    {author._id === postAuthorId && (
                      <span className="author-badge">Author</span>
                    )}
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
                        onClick={() => handleDelete(comment._id)}
                        className="comment-delete-btn"
                        title="Delete comment"
                        aria-label="Delete comment"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>

                <div className="comment-text">{comment.content}</div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};

export default CommentSection;
