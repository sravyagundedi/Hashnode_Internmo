import React from 'react';
import { Link } from 'react-router-dom';
import { Code, Terminal, Heart } from 'lucide-react';

const Footer = () => {
  return (
    <footer className="footer-container">
      <div className="footer-inner">
        <div className="footer-brand-col">
          <Link to="/" className="footer-brand">
            <span className="brand-badge">&lt;/&gt;</span>
            <span className="brand-text">Hashnode</span>
          </Link>
          <p className="footer-tagline">
            A developer-first blogging and publishing platform built with pure MERN stack.
          </p>
        </div>

        <div className="footer-links-col">
          <h4 className="footer-heading">Platform</h4>
          <ul className="footer-links">
            <li>
              <Link to="/">Explore Feed</Link>
            </li>
            <li>
              <Link to="/tags">Browse Tags</Link>
            </li>
            <li>
              <Link to="/editor/new">Write an Article</Link>
            </li>
            <li>
              <Link to="/dashboard">Dashboard</Link>
            </li>
          </ul>
        </div>

        <div className="footer-links-col">
          <h4 className="footer-heading">Stack</h4>
          <ul className="footer-badges">
            <li><span className="badge">MongoDB</span></li>
            <li><span className="badge">Express.js</span></li>
            <li><span className="badge">React 18</span></li>
            <li><span className="badge">Node.js</span></li>
            <li><span className="badge">Markdown + GFM</span></li>
          </ul>
        </div>
      </div>

      <div className="footer-bottom">
        <div className="footer-bottom-inner">
          <p className="footer-copy">
            &copy; {new Date().getFullYear()} Hashnode. Built for developers, by developers.
          </p>
          <div className="footer-meta">
            <span>Fast</span> • <span>Markdown Native</span> • <span>Accessible</span>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
