import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';
import { Hash, Search } from 'lucide-react';

const TagsPage = () => {
  const [tags, setTags] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchTags = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const { data } = await api.get('/tags');
      setTags(data);
    } catch (err) {
      setError('Failed to load tags from server');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTags();
  }, []);

  const filteredTags = tags.filter((t) =>
    (t.name || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="tags-page-container">
      <header className="tags-page-header">
        <h1 className="tags-page-title">Explore Topics & Tags</h1>
        <p className="tags-page-subtitle">
          Follow your favorite technologies, programming languages, and engineering concepts.
        </p>

        <div className="search-bar-wrapper search-bar-centered">
          <Search size={18} className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search tags (e.g. react, nodejs, devops)..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            aria-label="Filter tags"
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              className="search-clear-btn"
              aria-label="Clear filter"
            >
              &times;
            </button>
          )}
        </div>
      </header>

      <main className="tags-page-content">
        {isLoading && <LoadingSpinner message="Loading topics..." />}
        {error && <ErrorMessage message={error} onRetry={fetchTags} />}

        {!isLoading && !error && filteredTags.length === 0 && (
          <div className="empty-state">
            <Hash size={44} strokeWidth={1.5} className="empty-state-icon" />
            <h3 className="empty-state-title">No tags found</h3>
            <p className="empty-state-desc">
              No topics match "{searchTerm}". Try a different search term.
            </p>
          </div>
        )}

        <div className="tags-grid">
          {filteredTags.map((tag) => (
            <Link key={tag._id} to={`/tag/${tag.slug}`} className="tag-card">
              <div className="tag-card-icon">
                <Hash size={20} />
              </div>
              <div className="tag-card-info">
                <h3 className="tag-card-name">#{tag.name}</h3>
                <span className="tag-card-count">
                  {tag.postCount} {tag.postCount === 1 ? 'article' : 'articles'}
                </span>
              </div>
            </Link>
          ))}
        </div>
      </main>
    </div>
  );
};

export default TagsPage;
