import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../hooks/useAuth';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';
import ConfirmModal from '../components/common/ConfirmModal';
import TagPill from '../components/post/TagPill';
import {
  Edit3,
  Trash2,
  Eye,
  PlusCircle,
  FileText,
  CheckCircle,
  Clock,
  Calendar,
  Layers
} from 'lucide-react';
import toast from 'react-hot-toast';

const Dashboard = () => {
  const { user } = useAuth();
  const [posts, setPosts] = useState([]);
  const [activeTab, setActiveTab] = useState('all'); // 'all' | 'published' | 'draft'
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // Delete modal state
  const [postToDelete, setPostToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchMyPosts = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const { data } = await api.get('/posts/mine');
      setPosts(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch your articles.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchMyPosts();
  }, []);

  const handleDelete = async () => {
    if (!postToDelete) return;
    setIsDeleting(true);
    try {
      await api.delete(`/posts/${postToDelete._id}`);
      setPosts((prev) => prev.filter((p) => p._id !== postToDelete._id));
      toast.success('Article deleted successfully');
      setPostToDelete(null);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete article');
    } finally {
      setIsDeleting(false);
    }
  };

  const filteredPosts = posts.filter((post) => {
    if (activeTab === 'published') return post.status === 'published';
    if (activeTab === 'draft') return post.status === 'draft';
    return true;
  });

  const totalCount = posts.length;
  const publishedCount = posts.filter((p) => p.status === 'published').length;
  const draftCount = posts.filter((p) => p.status === 'draft').length;

  return (
    <div className="dashboard-container">
      {/* Dashboard Top Header */}
      <div className="dashboard-header">
        <div className="dashboard-welcome">
          <h1 className="dashboard-title">Author Dashboard</h1>
          <p className="dashboard-subtitle">
            Manage your articles, drafts, and track your publications.
          </p>
        </div>

        <Link to="/editor/new" className="btn btn-primary write-new-btn">
          <PlusCircle size={16} className="icon-mr" />
          Write New Article
        </Link>
      </div>

      {/* Metrics Row */}
      <div className="dashboard-metrics-grid">
        <div className="metric-card">
          <div className="metric-icon metric-icon-blue">
            <Layers size={22} />
          </div>
          <div className="metric-details">
            <span className="metric-value">{totalCount}</span>
            <span className="metric-label">Total Articles</span>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon metric-icon-green">
            <CheckCircle size={22} />
          </div>
          <div className="metric-details">
            <span className="metric-value">{publishedCount}</span>
            <span className="metric-label">Published</span>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon metric-icon-amber">
            <Clock size={22} />
          </div>
          <div className="metric-details">
            <span className="metric-value">{draftCount}</span>
            <span className="metric-label">Drafts</span>
          </div>
        </div>
      </div>

      {/* Tabs Filter Bar */}
      <div className="dashboard-tabs">
        <button
          onClick={() => setActiveTab('all')}
          className={`tab-btn ${activeTab === 'all' ? 'active' : ''}`}
        >
          All Posts ({totalCount})
        </button>
        <button
          onClick={() => setActiveTab('published')}
          className={`tab-btn ${activeTab === 'published' ? 'active' : ''}`}
        >
          Published ({publishedCount})
        </button>
        <button
          onClick={() => setActiveTab('draft')}
          className={`tab-btn ${activeTab === 'draft' ? 'active' : ''}`}
        >
          Drafts ({draftCount})
        </button>
      </div>

      {/* Posts Table / List */}
      <main className="dashboard-content">
        {isLoading && <LoadingSpinner message="Loading your articles..." />}
        {error && <ErrorMessage message={error} onRetry={fetchMyPosts} />}

        {!isLoading && !error && filteredPosts.length === 0 && (
          <div className="empty-state">
            <FileText size={44} strokeWidth={1.5} className="empty-state-icon" />
            <h3 className="empty-state-title">No articles found</h3>
            <p className="empty-state-desc">
              {activeTab === 'draft'
                ? "You don't have any saved drafts."
                : activeTab === 'published'
                ? "You haven't published any articles yet."
                : 'Start sharing your knowledge by writing your first article!'}
            </p>
            <Link to="/editor/new" className="btn btn-primary mt-4">
              <PlusCircle size={16} className="icon-mr" />
              Write an Article
            </Link>
          </div>
        )}

        {!isLoading && !error && filteredPosts.length > 0 && (
          <div className="dashboard-posts-list">
            {filteredPosts.map((post) => (
              <div key={post._id} className="dashboard-post-card">
                <div className="dashboard-post-main">
                  <div className="dashboard-status-row">
                    <span
                      className={`status-pill ${
                        post.status === 'published' ? 'status-published' : 'status-draft'
                      }`}
                    >
                      {post.status.toUpperCase()}
                    </span>
                    <span className="dashboard-post-date">
                      <Calendar size={13} className="meta-icon" />
                      {new Date(post.createdAt).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric'
                      })}
                    </span>
                  </div>

                  <h3 className="dashboard-post-title">
                    <Link to={`/post/${post.slug}`}>{post.title}</Link>
                  </h3>

                  {post.excerpt && (
                    <p className="dashboard-post-excerpt">{post.excerpt}</p>
                  )}

                  {post.tags && post.tags.length > 0 && (
                    <div className="dashboard-post-tags">
                      {post.tags.map((t) => (
                        <TagPill key={t._id || t.slug || t} tag={t} size="small" />
                      ))}
                    </div>
                  )}
                </div>

                <div className="dashboard-post-actions">
                  <Link
                    to={`/post/${post.slug}`}
                    className="btn btn-secondary btn-sm"
                    title="View article"
                  >
                    <Eye size={15} className="icon-mr" />
                    View
                  </Link>
                  <Link
                    to={`/editor/${post._id}`}
                    className="btn btn-secondary btn-sm"
                    title="Edit article"
                  >
                    <Edit3 size={15} className="icon-mr" />
                    Edit
                  </Link>
                  <button
                    onClick={() => setPostToDelete(post)}
                    className="btn btn-danger btn-sm"
                    title="Delete article"
                  >
                    <Trash2 size={15} className="icon-mr" />
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={Boolean(postToDelete)}
        title="Delete Article"
        message={`Are you sure you want to delete "${postToDelete?.title}"? This action cannot be undone.`}
        confirmText="Yes, delete it"
        isLoading={isDeleting}
        onConfirm={handleDelete}
        onCancel={() => setPostToDelete(null)}
      />
    </div>
  );
};

export default Dashboard;
