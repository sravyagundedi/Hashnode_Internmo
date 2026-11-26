import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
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
  Compass
} from 'lucide-react';

const Navbar = () => {
  const { user, status, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [theme, setTheme] = useState(() => localStorage.getItem('theme') || 'light');
  const dropdownRef = useRef(null);

  // Sync theme
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Close menus on route navigation
  useEffect(() => {
    setDropdownOpen(false);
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
          </nav>
        </div>

        {/* Right Action Items */}
        <div className="navbar-actions">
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
              <Link to="/editor/new" className="btn btn-primary btn-sm write-btn">
                <Edit3 size={16} className="icon-mr" />
                Write
              </Link>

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
    </header>
  );
};

export default Navbar;
