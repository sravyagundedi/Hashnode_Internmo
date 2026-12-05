import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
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
  Layers,
  Heart,
  MessageSquare,
  Users,
  BarChart3,
  Globe,
  FileEdit
} from 'lucide-react';
import toast from 'react-hot-toast';

const Dashboard = () => {
  const [posts, setPosts] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [activeTab, setActiveTab] = useState('all'); // 'all' | 'published' | 'draft'
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // Delete modal & status toggle state
  const [postToDelete, setPostToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [togglingId, setTogglingId] = useState(null);

  const fetchDashboardData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [postsRes, analyticsRes] = await Promise.all([
        api.get('/posts/mine'),
        api.get('/posts/analytics')
      ]);
      setPosts(postsRes.data);
      setAnalytics(analyticsRes.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch your articles.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const handleToggleStatus = async (post) => {
    const nextStatus = post.status === 'published' ? 'draft' : 'published';
    setTogglingId(post._id);
    try {
      const { data } = await api.put(`/posts/${post._id}`, { status: nextStatus });
      setPosts((prev) =>
        prev.map((p) => (p._id === post._id ? { ...p, status: data.status } : p))
      );
      toast.success(
        nextStatus === 'published' ? 'Article published to feed!' : 'Article moved to drafts'
      );
      // Refresh analytics summary silently
      api
        .get('/posts/analytics')
        .then((res) => setAnalytics(res.data))
        .catch(() => {});
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update status');
    } finally {
      setTogglingId(null);
    }
  };

  const handleDelete = async () => {
    if (!postToDelete) return;
    setIsDeleting(true);
    try {
      await api.delete(`/posts/${postToDelete._id}`);
      setPosts((prev) => prev.filter((p) => p._id !== postToDelete._id));
      toast.success('Article deleted successfully');
      setPostToDelete(null);
      api
        .get('/posts/analytics')
        .then((res) => setAnalytics(res.data))
        .catch(() => {});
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
  const summary = analytics?.summary || {};
  const topPosts = analytics?.topPosts || [];
  const maxChartViews = Math.max(1, ...topPosts.map((p) => p.views || 0));

  return (
    <div className="dashboard-container">
      {/* Dashboard Top Header */}
      <div className="dashboard-header">
        <div className="dashboard-welcome">
          <h1 className="dashboard-title">Author Studio & Analytics</h1>
          <p className="dashboard-subtitle">
            Monitor readership telemetry, manage drafts, and grow your developer audience.
          </p>
        </div>

        <Link to="/editor/new" className="btn btn-primary write-new-btn">
          <PlusCircle size={16} className="icon-mr" />
          Write New Article
        </Link>
      </div>

      {/* Analytics KPI Cards */}
      <div className="dashboard-metrics-grid">
        <div className="metric-card">
          <div className="metric-icon metric-icon-blue">
            <Eye size={22} />
          </div>
          <div className="metric-details">
            <span className="metric-value">{summary.totalViews ?? 0}</span>
            <span className="metric-label">Total Views</span>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon metric-icon-rose">
            <Heart size={22} />
          </div>
          <div className="metric-details">
            <span className="metric-value">{summary.totalLikes ?? 0}</span>
            <span className="metric-label">Total Reactions</span>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon metric-icon-green">
            <MessageSquare size={22} />
          </div>
          <div className="metric-details">
            <span className="metric-value">{summary.totalComments ?? 0}</span>
            <span className="metric-label">Discussions</span>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon metric-icon-purple">
            <Users size={22} />
          </div>
          <div className="metric-details">
            <span className="metric-value">{summary.followersCount ?? 0}</span>
            <span className="metric-label">Followers</span>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon metric-icon-amber">
            <Layers size={22} />
          </div>
          <div className="metric-details">
            <span className="metric-value">
              {publishedCount} / {totalCount}
            </span>
            <span className="metric-label">Published / Total</span>
          </div>
        </div>
      </div>

      {/* Article Performance Chart */}
      {topPosts.length > 0 && (
        <section className="dashboard-chart-card">
          <div className="chart-card-header">
            <div className="chart-card-title-group">
              <BarChart3 size={18} className="text-primary icon-mr" />
              <h3>Top Performing Articles</h3>
            </div>
            <span className="chart-legend">Views &amp; Reactions</span>
          </div>

          <div className="chart-bars-list">
            {topPosts.map((tp) => {
              const pct = Math.max(4, Math.round(((tp.views || 0) / maxChartViews) * 100));
              return (
                <div key={tp._id} className="chart-bar-row">
                  <div className="chart-bar-label">
                    <Link to={`/post/${tp.slug}`} className="chart-article-link">
                      {tp.title}
                    </Link>
                  </div>
                  <div className="chart-bar-track">
                    <div
                      className="chart-bar-fill"
                      style={{ width: `${pct}%` }}
                      title={`${tp.views} views`}
                    ></div>
                  </div>
                  <div className="chart-bar-stats">
                    <span>{tp.views} views</span>
                    <span>•</span>
                    <span>{tp.likesCount} likes</span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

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
        {error && <ErrorMessage message={error} onRetry={fetchDashboardData} />}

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
                      {post.status === 'published' ? (
                        <CheckCircle size={12} className="icon-mr" />
                      ) : (
                        <Clock size={12} className="icon-mr" />
                      )}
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
                    <span className="dashboard-post-stat">
                      <Eye size={13} className="meta-icon" />
                      {post.views || 0}
                    </span>
                    <span className="dashboard-post-stat">
                      <Heart size={13} className="meta-icon" />
                      {post.likes?.length || 0}
                    </span>
                    <span className="dashboard-post-stat">
                      <MessageSquare size={13} className="meta-icon" />
                      {post.commentsCount || 0}
                    </span>
                  </div>

                  <h3 className="dashboard-post-title">
                    <Link to={`/post/${post.slug}`}>{post.title}</Link>
                  </h3>

                  {post.excerpt && <p className="dashboard-post-excerpt">{post.excerpt}</p>}

                  {post.tags && post.tags.length > 0 && (
                    <div className="dashboard-post-tags">
                      {post.tags.map((t) => (
                        <TagPill key={t._id || t.slug || t} tag={t} size="small" />
                      ))}
                    </div>
                  )}
                </div>

                <div className="dashboard-post-actions">
                  <button
                    type="button"
                    onClick={() => handleToggleStatus(post)}
                    disabled={togglingId === post._id}
                    className="btn btn-secondary btn-sm"
                    title={post.status === 'published' ? 'Move to draft' : 'Publish article'}
                  >
                    {post.status === 'published' ? (
                      <>
                        <FileEdit size={15} className="icon-mr" />
                        Unpublish
                      </>
                    ) : (
                      <>
                        <Globe size={15} className="icon-mr" />
                        Publish
                      </>
                    )}
                  </button>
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
