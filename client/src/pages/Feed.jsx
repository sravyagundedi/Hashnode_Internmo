import React, { useState, useEffect, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useSocket } from '../hooks/useSocket';
import api from '../api/axios';
import PostList from '../components/post/PostList';
import TagPill from '../components/post/TagPill';
import ActivityTicker from '../components/feed/ActivityTicker';
import {
  Search,
  Compass,
  RefreshCw,
  TrendingUp,
  Clock,
  Bookmark,
  Sparkles,
  Edit3,
  MessageSquare,
  ArrowRight,
  Users,
  Eye,
  ChevronDown
} from 'lucide-react';
import toast from 'react-hot-toast';

const PAGE_LIMIT = 6;

const Feed = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialSearch = searchParams.get('search') || '';

  const { status } = useAuth();
  const { socket } = useSocket();

  const [posts, setPosts] = useState([]);
  const [popularTags, setPopularTags] = useState([]);
  const [searchTerm, setSearchTerm] = useState(initialSearch);
  const [debouncedSearch, setDebouncedSearch] = useState(initialSearch);
  const [activeTab, setActiveTab] = useState('latest'); // 'latest' | 'trending' | 'popular' | 'following' | 'bookmarks'
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [totalCount, setTotalCount] = useState(0);
  const [error, setError] = useState(null);
  const [newPostsAlert, setNewPostsAlert] = useState([]);

  // Debounce search term by 300ms
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchTerm);
      if (searchTerm) {
        setSearchParams({ search: searchTerm });
      } else {
        setSearchParams({});
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchTerm, setSearchParams]);

  // Fetch popular tags
  useEffect(() => {
    const fetchTags = async () => {
      try {
        const { data } = await api.get('/tags');
        setPopularTags(data.slice(0, 8));
      } catch (err) {
        console.error('Failed to load popular tags:', err);
      }
    };
    fetchTags();
  }, []);

  // Listen for real-time newly published or deleted articles
  useEffect(() => {
    if (!socket) return;

    const handleNewFeedPost = (newPost) => {
      setNewPostsAlert((prev) => {
        if (prev.some((p) => p._id === newPost._id)) return prev;
        return [newPost, ...prev];
      });
    };

    const handleDeletedPost = ({ postId }) => {
      setPosts((prev) => prev.filter((p) => p._id !== postId));
    };

    socket.on('feed:new_post', handleNewFeedPost);
    socket.on('feed:post_deleted', handleDeletedPost);
    return () => {
      socket.off('feed:new_post', handleNewFeedPost);
      socket.off('feed:post_deleted', handleDeletedPost);
    };
  }, [socket]);

  // Fetch posts based on tab, search, and page
  const fetchPosts = useCallback(
    async (pageToFetch = 1, append = false) => {
      if (append) {
        setIsLoadingMore(true);
      } else {
        setIsLoading(true);
      }
      setError(null);

      try {
        if (activeTab === 'bookmarks') {
          const { data } = await api.get('/posts/bookmarked');
          setPosts(data);
          setHasMore(false);
          setTotalCount(data.length);
        } else {
          const params = new URLSearchParams();
          params.append('meta', 'true');
          params.append('page', String(pageToFetch));
          params.append('limit', String(PAGE_LIMIT));

          if (debouncedSearch) params.append('search', debouncedSearch);
          if (activeTab === 'trending') params.append('sort', 'trending');
          if (activeTab === 'popular') params.append('sort', 'popular');
          if (activeTab === 'following') params.append('following', 'true');

          const { data } = await api.get(`/posts?${params.toString()}`);
          const fetched = data.posts || [];
          setPosts((prev) => (append ? [...prev, ...fetched] : fetched));
          setPage(data.page || pageToFetch);
          setHasMore(Boolean(data.hasMore));
          setTotalCount(data.total || fetched.length);
        }
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load posts from server.');
      } finally {
        setIsLoading(false);
        setIsLoadingMore(false);
      }
    },
    [debouncedSearch, activeTab]
  );

  useEffect(() => {
    setPage(1);
    fetchPosts(1, false);
  }, [fetchPosts]);

  const handleLoadMore = () => {
    if (!isLoadingMore && hasMore) {
      fetchPosts(page + 1, true);
    }
  };

  const loadNewPosts = () => {
    setPosts((prev) => {
      const existingIds = new Set(prev.map((p) => p._id));
      const uniqueNew = newPostsAlert.filter((p) => !existingIds.has(p._id));
      return [...uniqueNew, ...prev];
    });
    setNewPostsAlert([]);
    toast.success('Feed updated with latest articles!');
  };

  return (
    <div className="feed-page-container">
      {/* Feed Hero / Intro */}
      <section className="feed-hero">
        <div className="feed-hero-badge">
          <Compass size={14} className="icon-mr" />
          <span>The developer-first blogging & knowledge platform</span>
        </div>
        <h1 className="feed-hero-title">Where Developers Share Knowledge</h1>
        <p className="feed-hero-subtitle">
          Read real-world architecture guides, performance deep-dives, and code tutorials
          written by engineers worldwide.
        </p>

        {/* Search input with live debouncing */}
        <div className="search-bar-wrapper">
          <Search size={18} className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search articles by title (e.g. React, Node, Docker)..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            aria-label="Search articles by title"
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              className="search-clear-btn"
              aria-label="Clear search"
            >
              &times;
            </button>
          )}
        </div>

        {/* Popular Tags Pills */}
        {popularTags.length > 0 && (
          <div className="quick-tags-container">
            <span className="quick-tags-label">Trending topics:</span>
            <div className="quick-tags-list">
              {popularTags.map((tag) => (
                <TagPill key={tag._id} tag={tag} size="small" />
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Real-time New Post Alert Banner */}
      {newPostsAlert.length > 0 && (
        <div className="new-posts-banner" onClick={loadNewPosts}>
          <Sparkles size={16} className="icon-mr" />
          <span>
            {newPostsAlert.length} new {newPostsAlert.length === 1 ? 'article' : 'articles'}{' '}
            published in real time. <strong>Click to load</strong>
          </span>
        </div>
      )}

      {/* Main Feed Content Layout */}
      <div className="feed-grid-layout">
        <main className="feed-content-main">
          {/* Navigation Tabs */}
          <div className="feed-tabs-bar">
            <div className="feed-tabs-left">
              <button
                onClick={() => setActiveTab('latest')}
                className={`feed-tab-btn ${activeTab === 'latest' ? 'active' : ''}`}
              >
                <Clock size={15} className="icon-mr" />
                Latest
              </button>
              <button
                onClick={() => setActiveTab('trending')}
                className={`feed-tab-btn ${activeTab === 'trending' ? 'active' : ''}`}
              >
                <TrendingUp size={15} className="icon-mr" />
                Trending
              </button>
              <button
                onClick={() => setActiveTab('popular')}
                className={`feed-tab-btn ${activeTab === 'popular' ? 'active' : ''}`}
              >
                <Eye size={15} className="icon-mr" />
                Most Viewed
              </button>
              {status === 'authenticated' && (
                <>
                  <button
                    onClick={() => setActiveTab('following')}
                    className={`feed-tab-btn ${activeTab === 'following' ? 'active' : ''}`}
                  >
                    <Users size={15} className="icon-mr" />
                    Following
                  </button>
                  <button
                    onClick={() => setActiveTab('bookmarks')}
                    className={`feed-tab-btn ${activeTab === 'bookmarks' ? 'active' : ''}`}
                  >
                    <Bookmark size={15} className="icon-mr" />
                    Reading List
                  </button>
                </>
              )}
            </div>

            <button
              onClick={() => fetchPosts(1, false)}
              className="feed-refresh-btn"
              title="Refresh articles"
              aria-label="Refresh feed"
            >
              <RefreshCw size={15} />
            </button>
          </div>

          <PostList
            posts={posts}
            isLoading={isLoading}
            error={error}
            onRetry={() => fetchPosts(1, false)}
            emptyTitle={
              activeTab === 'bookmarks'
                ? 'Your reading list is empty'
                : activeTab === 'following'
                ? 'Your Following feed is quiet'
                : debouncedSearch
                ? `No articles found matching "${debouncedSearch}"`
                : 'No articles published yet'
            }
            emptyDescription={
              activeTab === 'bookmarks'
                ? 'Bookmark interesting articles to read them later in your personal reading list!'
                : activeTab === 'following'
                ? 'Follow engineers whose writing you enjoy to build your personalized developer feed.'
                : debouncedSearch
                ? 'Try searching with different keywords or browse trending topics.'
                : 'The developer floor is open. Write and publish the very first real article on Hashnode!'
            }
            emptyAction={
              activeTab === 'following' ? (
                <button
                  type="button"
                  onClick={() => setActiveTab('latest')}
                  className="btn btn-primary btn-sm"
                >
                  Discover Authors
                </button>
              ) : activeTab !== 'bookmarks' && !debouncedSearch ? (
                <Link to="/editor/new" className="btn btn-primary btn-sm">
                  <Edit3 size={15} className="icon-mr" />
                  Write the First Article
                </Link>
              ) : null
            }
          />

          {/* Pagination Load More */}
          {!isLoading && !error && hasMore && (
            <div className="feed-load-more-wrap">
              <button
                type="button"
                onClick={handleLoadMore}
                disabled={isLoadingMore}
                className="btn btn-secondary feed-load-more-btn"
              >
                <ChevronDown size={16} className="icon-mr" />
                {isLoadingMore
                  ? 'Loading more articles...'
                  : `Load More Articles (${posts.length} of ${totalCount})`}
              </button>
            </div>
          )}
        </main>

        {/* Feed Right Sidebar */}
        <aside className="feed-sidebar">
          {/* Real-time Activity Ticker */}
          <ActivityTicker />

          {/* Developer Lounge Card */}
          <div className="feed-sidebar-card lounge-promo-card">
            <div className="sidebar-card-header">
              <MessageSquare size={16} className="text-primary mr-1" />
              <h4>Community Lounge</h4>
            </div>
            <p className="sidebar-card-text">
              Real-time engineering chat room. Share code snippets and discuss systems design with fellow developers.
            </p>
            <Link to="/lounge" className="btn btn-secondary btn-sm btn-block lounge-cta-btn">
              <span>Open Developer Lounge</span>
              <ArrowRight size={14} className="ml-1" />
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
};

export default Feed;
