import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../api/axios';
import PostList from '../components/post/PostList';
import TagPill from '../components/post/TagPill';
import { Search, Compass, RefreshCw } from 'lucide-react';

const Feed = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialSearch = searchParams.get('search') || '';

  const [posts, setPosts] = useState([]);
  const [popularTags, setPopularTags] = useState([]);
  const [searchTerm, setSearchTerm] = useState(initialSearch);
  const [debouncedSearch, setDebouncedSearch] = useState(initialSearch);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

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

  // Fetch popular tags for quick filtering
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

  // Fetch posts with debounced search
  const fetchPosts = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const url = debouncedSearch
        ? `/posts?search=${encodeURIComponent(debouncedSearch)}`
        : '/posts';
      const { data } = await api.get(url);
      setPosts(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load posts from server.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchPosts();
  }, [debouncedSearch]);

  return (
    <div className="feed-page-container">
      {/* Feed Hero / Intro */}
      <section className="feed-hero">
        <div className="feed-hero-badge">
          <Compass size={14} className="icon-mr" />
          <span>Discover developer stories, tutorials & insights</span>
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

      {/* Post List */}
      <main className="feed-content">
        <div className="feed-header-row">
          <h2 className="feed-section-heading">
            {debouncedSearch ? `Search results for "${debouncedSearch}"` : 'Latest Articles'}
          </h2>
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
            debouncedSearch
              ? `No articles found matching "${debouncedSearch}"`
              : 'No articles published yet'
          }
          emptyDescription={
            debouncedSearch
              ? 'Try searching with different keywords or browse trending tags.'
              : 'Be the first developer to publish an article on Hashnode!'
          }
        />
      </main>
    </div>
  );
};

export default Feed;
