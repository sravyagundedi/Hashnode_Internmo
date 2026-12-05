import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../api/axios';
import { useAuth } from '../../hooks/useAuth';
import {
  Search,
  FileText,
  Hash,
  User,
  Edit3,
  MessageSquare,
  LayoutDashboard,
  Compass,
  X,
  CornerDownLeft
} from 'lucide-react';

const CommandPalette = ({ isOpen, onClose }) => {
  const navigate = useNavigate();
  const { status } = useAuth();
  const inputRef = useRef(null);

  const [query, setQuery] = useState('');
  const [results, setResults] = useState({ posts: [], tags: [], users: [] });
  const [isSearching, setIsSearching] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setResults({ posts: [], tags: [], users: [] });
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const trimmed = query.trim();
    if (!trimmed) {
      setResults({ posts: [], tags: [], users: [] });
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    const timer = setTimeout(async () => {
      try {
        const { data } = await api.get(`/posts/search/global?q=${encodeURIComponent(trimmed)}`);
        setResults({
          posts: data.posts || [],
          tags: data.tags || [],
          users: data.users || []
        });
        setActiveIndex(0);
      } catch (err) {
        console.error('Global search error:', err);
      } finally {
        setIsSearching(false);
      }
    }, 220);

    return () => clearTimeout(timer);
  }, [query, isOpen]);

  const quickActions = [
    { id: 'action-feed', label: 'Explore Feed', path: '/', icon: Compass },
    { id: 'action-tags', label: 'Browse All Tags', path: '/tags', icon: Hash },
    { id: 'action-lounge', label: 'Open Developer Lounge', path: '/lounge', icon: MessageSquare },
    ...(status === 'authenticated'
      ? [
          { id: 'action-write', label: 'Write New Article', path: '/editor/new', icon: Edit3 },
          { id: 'action-dashboard', label: 'Author Dashboard & Analytics', path: '/dashboard', icon: LayoutDashboard }
        ]
      : [])
  ];

  // Flatten items for keyboard navigation
  const flatItems = query.trim()
    ? [
        ...results.posts.map((p) => ({ type: 'post', item: p, path: `/post/${p.slug}` })),
        ...results.tags.map((t) => ({ type: 'tag', item: t, path: `/tag/${t.slug}` })),
        ...results.users.map((u) => ({ type: 'user', item: u, path: `/profile/${u._id}` }))
      ]
    : quickActions.map((a) => ({ type: 'action', item: a, path: a.path }));

  const handleSelect = (path) => {
    onClose();
    navigate(path);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (flatItems.length > 0) {
        setActiveIndex((prev) => (prev + 1) % flatItems.length);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (flatItems.length > 0) {
        setActiveIndex((prev) => (prev - 1 + flatItems.length) % flatItems.length);
      }
    } else if (e.key === 'Enter' && flatItems[activeIndex]) {
      e.preventDefault();
      handleSelect(flatItems[activeIndex].path);
    }
  };

  if (!isOpen) return null;

  let currentRenderIdx = 0;

  return (
    <div
      className="cmd-palette-overlay"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Global Command Palette"
    >
      <div className="cmd-palette-modal" onClick={(e) => e.stopPropagation()}>
        <div className="cmd-palette-header">
          <Search size={18} className="cmd-search-icon" />
          <input
            ref={inputRef}
            type="text"
            className="cmd-palette-input"
            placeholder="Search articles, #tags, developers, or jump to a page..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
          />
          <button
            type="button"
            className="cmd-close-btn"
            onClick={onClose}
            aria-label="Close search"
          >
            <X size={16} />
          </button>
        </div>

        <div className="cmd-palette-body">
          {!query.trim() ? (
            <div className="cmd-section">
              <div className="cmd-section-title">Quick Navigation</div>
              {quickActions.map((action) => {
                const idx = currentRenderIdx++;
                const Icon = action.icon;
                return (
                  <button
                    key={action.id}
                    type="button"
                    className={`cmd-item ${idx === activeIndex ? 'active' : ''}`}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => handleSelect(action.path)}
                  >
                    <div className="cmd-item-left">
                      <Icon size={16} className="cmd-item-icon" />
                      <span>{action.label}</span>
                    </div>
                    <CornerDownLeft size={14} className="cmd-enter-hint" />
                  </button>
                );
              })}
            </div>
          ) : isSearching ? (
            <div className="cmd-empty-state">Searching across Hashnode...</div>
          ) : flatItems.length === 0 ? (
            <div className="cmd-empty-state">
              No articles, tags, or developers matched "{query}".
            </div>
          ) : (
            <>
              {results.posts.length > 0 && (
                <div className="cmd-section">
                  <div className="cmd-section-title">Articles</div>
                  {results.posts.map((post) => {
                    const idx = currentRenderIdx++;
                    return (
                      <button
                        key={post._id}
                        type="button"
                        className={`cmd-item ${idx === activeIndex ? 'active' : ''}`}
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() => handleSelect(`/post/${post.slug}`)}
                      >
                        <div className="cmd-item-left">
                          <FileText size={16} className="cmd-item-icon text-primary" />
                          <div className="cmd-item-text">
                            <span className="cmd-item-title">{post.title}</span>
                            <span className="cmd-item-sub">
                              by {post.author?.name || 'Author'} • {post.views || 0} views
                            </span>
                          </div>
                        </div>
                        <CornerDownLeft size={14} className="cmd-enter-hint" />
                      </button>
                    );
                  })}
                </div>
              )}

              {results.tags.length > 0 && (
                <div className="cmd-section">
                  <div className="cmd-section-title">Tags</div>
                  {results.tags.map((tag) => {
                    const idx = currentRenderIdx++;
                    return (
                      <button
                        key={tag._id}
                        type="button"
                        className={`cmd-item ${idx === activeIndex ? 'active' : ''}`}
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() => handleSelect(`/tag/${tag.slug}`)}
                      >
                        <div className="cmd-item-left">
                          <Hash size={16} className="cmd-item-icon text-success" />
                          <span className="cmd-item-title">#{tag.name}</span>
                        </div>
                        <CornerDownLeft size={14} className="cmd-enter-hint" />
                      </button>
                    );
                  })}
                </div>
              )}

              {results.users.length > 0 && (
                <div className="cmd-section">
                  <div className="cmd-section-title">Developers</div>
                  {results.users.map((dev) => {
                    const idx = currentRenderIdx++;
                    return (
                      <button
                        key={dev._id}
                        type="button"
                        className={`cmd-item ${idx === activeIndex ? 'active' : ''}`}
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() => handleSelect(`/profile/${dev._id}`)}
                      >
                        <div className="cmd-item-left">
                          {dev.avatarUrl ? (
                            <img src={dev.avatarUrl} alt={dev.name} className="cmd-user-avatar" />
                          ) : (
                            <User size={16} className="cmd-item-icon" />
                          )}
                          <div className="cmd-item-text">
                            <span className="cmd-item-title">{dev.name}</span>
                            {dev.bio && <span className="cmd-item-sub">{dev.bio}</span>}
                          </div>
                        </div>
                        <CornerDownLeft size={14} className="cmd-enter-hint" />
                      </button>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>

        <div className="cmd-palette-footer">
          <span><kbd>↑</kbd><kbd>↓</kbd> Navigate</span>
          <span><kbd>↵</kbd> Open</span>
          <span><kbd>ESC</kbd> Close</span>
        </div>
      </div>
    </div>
  );
};

export default CommandPalette;
