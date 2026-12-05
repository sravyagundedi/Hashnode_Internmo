import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useSocket } from '../../hooks/useSocket';
import CommandPalette from '../common/CommandPalette';
import {
  Edit3,
  Moon,
  Sun,
  Menu,
  X,
  User,
  Settings,
  LayoutDashboard,
  LogOut,
  Hash,
  Compass,
  Bell,
  Heart,
  MessageSquare,
  Search,
  UserPlus,
  CornerDownRight
} from 'lucide-react';

const Navbar = () => {
  const { user, status, logout } = useAuth();
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useSocket();
  const navigate = useNavigate();
  const location = useLocation();

  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [notifDropdownOpen, setNotifDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [theme, setTheme] = useState(() => localStorage.getItem('theme') || 'light');

  const dropdownRef = useRef(null);
  const notifRef = useRef(null);

  // Global Ctrl+K / Cmd+K shortcut for Command Palette
  useEffect(() => {
    const handleGlobalKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleGlobalKey);
    return () => window.removeEventListener('keydown', handleGlobalKey);
  }, []);

  // Sync theme
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setNotifDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Close menus on route navigation
  useEffect(() => {
    setDropdownOpen(false);
    setNotifDropdownOpen(false);
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const isAuthenticated = status === 'authenticated' && user;

  return (
    <header className="navbar-container">
      <div className="navbar-inner">
        {/* Brand Logo */}
        <div className="navbar-brand-group">
          <Link to="/" className="navbar-brand">
            <span className="brand-badge">&lt;/&gt;</span>
            <span className="brand-text">Hashnode</span>
          </Link>

          <nav className="navbar-nav-links desktop-only">
            <Link
              to="/"
              className={`nav-link ${location.pathname === '/' ? 'active' : ''}`}
            >
              <Compass size={16} className="icon-mr" />
              Feed
            </Link>
            <Link
              to="/tags"
              className={`nav-link ${location.pathname === '/tags' ? 'active' : ''}`}
            >
              <Hash size={16} className="icon-mr" />
              Tags
            </Link>
            <Link
              to="/lounge"
              className={`nav-link ${location.pathname === '/lounge' ? 'active' : ''}`}
            >
              <MessageSquare size={16} className="icon-mr" />
              Lounge
              <span className="nav-live-dot" title="Live developer chat"></span>
            </Link>
          </nav>
        </div>

        {/* Right Action Items */}
        <div className="navbar-actions">
          {/* Global Command Palette Search Trigger */}
          <button
            type="button"
            onClick={() => setCmdOpen(true)}
            className="nav-cmd-trigger"
            aria-label="Open global search"
            title="Search articles, tags & developers (Ctrl+K)"
          >
            <Search size={15} />
            <span className="nav-cmd-label desktop-only">Search...</span>
            <kbd className="nav-cmd-kbd desktop-only">⌘K</kbd>
          </button>

          {/* Theme Toggle Button */}
          <button
            onClick={toggleTheme}
            className="theme-toggle-btn"
            aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
            title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
          >
            {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
          </button>

          {/* Authenticated Actions */}
          {isAuthenticated ? (
            <div className="auth-nav-group desktop-only">
              {/* Write Button */}
              <Link to="/editor/new" className="btn btn-primary btn-sm write-btn">
                <Edit3 size={16} className="icon-mr" />
                Write
              </Link>

              {/* Real-time Notifications Bell */}
              <div className="notif-dropdown-wrapper" ref={notifRef}>
                <button
                  onClick={() => setNotifDropdownOpen((prev) => !prev)}
                  className="nav-icon-btn notif-btn"
                  aria-label="Realtime notifications"
                  title="Notifications"
                >
                  <Bell size={18} />
                  {unreadCount > 0 && (
                    <span className="notif-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>
                  )}
                </button>

                {notifDropdownOpen && (
                  <div className="notif-menu">
                    <div className="notif-menu-header">
                      <h4 className="notif-menu-title">Notifications</h4>
                      {unreadCount > 0 && (
                        <button
                          onClick={markAllAsRead}
                          className="mark-all-read-btn"
                        >
                          Mark all read
                        </button>
                      )}
                    </div>

                    <div className="notif-list">
                      {notifications.length === 0 ? (
                        <p className="empty-notif-msg">No notifications yet</p>
                      ) : (
                        notifications.slice(0, 10).map((n) => {
                          const targetLink =
                            n.type === 'follow'
                              ? `/profile/${n.sender?._id || ''}`
                              : `/post/${n.post?.slug || ''}`;
                          return (
                            <Link
                              key={n._id}
                              to={targetLink}
                              onClick={() => markAsRead(n._id)}
                              className={`notif-item ${!n.read ? 'unread' : ''}`}
                            >
                              <div className="notif-item-icon">
                                {n.type === 'like' ? (
                                  <Heart size={16} className="notif-icon-like" />
                                ) : n.type === 'follow' ? (
                                  <UserPlus size={16} className="notif-icon-follow" />
                                ) : n.type === 'reply' ? (
                                  <CornerDownRight size={16} className="notif-icon-comment" />
                                ) : (
                                  <MessageSquare size={16} className="notif-icon-comment" />
                                )}
                              </div>
                              <div className="notif-item-content">
                                <p className="notif-item-text">
                                  <strong>{n.sender?.name || 'Someone'}</strong>{' '}
                                  {n.type === 'like'
                                    ? 'liked'
                                    : n.type === 'follow'
                                    ? 'started following you'
                                    : n.type === 'reply'
                                    ? 'replied to you on'
                                    : 'commented on'}{' '}
                                  {n.type !== 'follow' && (
                                    <span>"{n.post?.title || 'your article'}"</span>
                                  )}
                                </p>
                                <span className="notif-item-time">
                                  {new Date(n.createdAt).toLocaleDateString('en-US', {
                                    month: 'short',
                                    day: 'numeric'
                                  })}
                                </span>
                              </div>
                            </Link>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Avatar & User Dropdown */}
              <div className="profile-dropdown-wrapper" ref={dropdownRef}>
                <button
                  onClick={() => setDropdownOpen((prev) => !prev)}
                  className="avatar-btn"
                  aria-expanded={dropdownOpen}
                  aria-haspopup="true"
                  aria-label="User profile menu"
                >
                  {user.avatarUrl ? (
                    <img
                      src={user.avatarUrl}
                      alt={user.name || 'User avatar'}
                      className="nav-avatar-img"
                    />
                  ) : (
                    <div className="nav-avatar-placeholder">
                      {(user.name || 'U').charAt(0).toUpperCase()}
                    </div>
                  )}
                </button>

                {dropdownOpen && (
                  <div className="dropdown-menu">
                    <div className="dropdown-header">
                      <p className="dropdown-user-name">{user.name}</p>
                      <p className="dropdown-user-email">{user.email}</p>
                    </div>

                    <div className="dropdown-divider"></div>

                    <Link to="/editor/new" className="dropdown-item mobile-only">
                      <Edit3 size={16} className="icon-mr" />
                      Write Post
                    </Link>
                    <Link to="/dashboard" className="dropdown-item">
                      <LayoutDashboard size={16} className="icon-mr" />
                      My Dashboard
                    </Link>
                    <Link to={`/profile/${user._id}`} className="dropdown-item">
                      <User size={16} className="icon-mr" />
                      Public Profile
                    </Link>
                    <Link to="/settings" className="dropdown-item">
                      <Settings size={16} className="icon-mr" />
                      Settings
                    </Link>

                    <div className="dropdown-divider"></div>

                    <button
                      onClick={handleLogout}
                      className="dropdown-item dropdown-logout-btn"
                    >
                      <LogOut size={16} className="icon-mr" />
                      Log out
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* Guest Actions */
            <div className="guest-nav-group desktop-only">
              <Link to="/login" className="btn btn-ghost btn-sm">
                Log In
              </Link>
              <Link to="/register" className="btn btn-primary btn-sm">
                Sign Up
              </Link>
            </div>
          )}

          {/* Mobile Hamburger Button */}
          <button
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="mobile-hamburger-btn mobile-only"
            aria-label="Toggle mobile menu"
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="mobile-nav-drawer mobile-only">
          <nav className="mobile-nav-links">
            <Link to="/" className="mobile-nav-link">
              <Compass size={18} className="icon-mr" />
              Explore Feed
            </Link>
            <Link to="/tags" className="mobile-nav-link">
              <Hash size={18} className="icon-mr" />
              Explore Tags
            </Link>
            <Link to="/lounge" className="mobile-nav-link">
              <MessageSquare size={18} className="icon-mr" />
              Developer Lounge
              <span className="badge-live-mobile">LIVE</span>
            </Link>
            {isAuthenticated ? (
              <>
                <Link to="/editor/new" className="mobile-nav-link">
                  <Edit3 size={18} className="icon-mr" />
                  Write a Post
                </Link>
                <Link to="/dashboard" className="mobile-nav-link">
                  <LayoutDashboard size={18} className="icon-mr" />
                  Dashboard
                </Link>
                <Link to={`/profile/${user._id}`} className="mobile-nav-link">
                  <User size={18} className="icon-mr" />
                  Profile
                </Link>
                <Link to="/settings" className="mobile-nav-link">
                  <Settings size={18} className="icon-mr" />
                  Settings
                </Link>
                <button
                  onClick={handleLogout}
                  className="mobile-nav-link mobile-logout-btn"
                >
                  <LogOut size={18} className="icon-mr" />
                  Log Out
                </button>
              </>
            ) : (
              <div className="mobile-auth-buttons">
                <Link to="/login" className="btn btn-secondary btn-block">
                  Log In
                </Link>
                <Link to="/register" className="btn btn-primary btn-block">
                  Sign Up
                </Link>
              </div>
            )}
          </nav>
        </div>
      )}

      <CommandPalette isOpen={cmdOpen} onClose={() => setCmdOpen(false)} />
    </header>
  );
};

export default Navbar;
