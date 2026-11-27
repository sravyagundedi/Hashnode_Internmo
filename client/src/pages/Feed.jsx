import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useSocket } from '../hooks/useSocket';
import api from '../api/axios';
import PostList from '../components/post/PostList';
import TagPill from '../components/post/TagPill';
import {
  Search,
  Compass,
  RefreshCw,
  TrendingUp,
  Clock,
  Bookmark,
  Sparkles
} from 'lucide-react';
import toast from 'react-hot-toast';

const Feed = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialSearch = searchParams.get('search') || '';

  const { status } = useAuth();
  const { socket } = useSocket();

  const [posts, setPosts] = useState([]);
  const [popularTags, setPopularTags] = useState([]);
  const [searchTerm, setSearchTerm] = useState(initialSearch);
  const [debouncedSearch, setDebouncedSearch] = useState(initialSearch);
  const [activeTab, setActiveTab] = useState('latest'); // 'latest' | 'trending' | 'bookmarks'
  const [isLoading, setIsLoading] = useState(true);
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

  // Listen for real-time newly published articles
  useEffect(() => {
    if (!socket) return;

    const handleNewFeedPost = (newPost) => {
      setNewPostsAlert((prev) => [newPost, ...prev]);
    };

    socket.on('feed:new_post', handleNewFeedPost);
    return () => {
      socket.off('feed:new_post', handleNewFeedPost);
    };
  }, [socket]);

  // Fetch posts based on tab and search
  const fetchPosts = async () => {
    setIsLoading(true);
    setError(null);
    try {
      if (activeTab === 'bookmarks') {
        const { data } = await api.get('/posts/bookmarked');
        setPosts(data);
      } else {
        let url = '/posts';
        const params = new URLSearchParams();
        if (debouncedSearch) params.append('search', debouncedSearch);
        if (activeTab === 'trending') params.append('sort', 'trending');

        const queryString = params.toString();
        if (queryString) url += `?${queryString}`;

        const { data } = await api.get(url);
        setPosts(data);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load posts from server.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchPosts();
  }, [debouncedSearch, activeTab]);

  const loadNewPosts = () => {
    setPosts((prev) => [...newPostsAlert, ...prev]);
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

      {/* Main Feed Content */}
      <main className="feed-content">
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
            {status === 'authenticated' && (
              <button
                onClick={() => setActiveTab('bookmarks')}
                className={`feed-tab-btn ${activeTab === 'bookmarks' ? 'active' : ''}`}
              >
                <Bookmark size={15} className="icon-mr" />
                Reading List
              </button>
            )}
          </div>

          <button
            onClick={fetchPosts}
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
          onRetry={fetchPosts}
          emptyTitle={
            activeTab === 'bookmarks'
              ? 'Your reading list is empty'
              : debouncedSearch
              ? `No articles found matching "${debouncedSearch}"`
              : 'No articles published yet'
          }
          emptyDescription={
            activeTab === 'bookmarks'
              ? 'Bookmark interesting articles to read them later in your personal reading list!'
              : debouncedSearch
              ? 'Try searching with different keywords or browse trending topics above.'
              : 'Be the first developer to publish an article on Hashnode!'
          }
        />
      </main>
    </div>
  );
};

export default Feed;
