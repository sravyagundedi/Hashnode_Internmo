import React from 'react';
import { Link } from 'react-router-dom';
import { Home, Compass, AlertTriangle } from 'lucide-react';

const NotFound = () => {
  return (
    <div className="not-found-container">
      <div className="not-found-content">
        <div className="not-found-icon">
          <AlertTriangle size={56} />
        </div>
        <h1 className="not-found-code">404</h1>
        <h2 className="not-found-title">Page Not Found</h2>
        <p className="not-found-desc">
          The page or article you are looking for does not exist, has been removed, or is a private draft.
        </p>

        <div className="not-found-actions">
          <Link to="/" className="btn btn-primary">
            <Home size={16} className="icon-mr" />
            Back to Feed
          </Link>
          <Link to="/tags" className="btn btn-secondary">
            <Compass size={16} className="icon-mr" />
            Explore Topics
          </Link>
        </div>
      </div>
    </div>
  );
};

export default NotFound;
