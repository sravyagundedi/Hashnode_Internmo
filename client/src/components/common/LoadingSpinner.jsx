import React from 'react';

const LoadingSpinner = ({ message = 'Loading...', size = 'medium', fullPage = false }) => {
  const sizeClasses = {
    small: 'spinner-sm',
    medium: 'spinner-md',
    large: 'spinner-lg'
  };

  const content = (
    <div className="spinner-wrapper" role="status" aria-live="polite">
      <div className={`spinner-circle ${sizeClasses[size] || 'spinner-md'}`}></div>
      {message && <p className="spinner-text">{message}</p>}
      <span className="sr-only">Loading</span>
    </div>
  );

  if (fullPage) {
    return <div className="spinner-fullpage">{content}</div>;
  }

  return content;
};

export default LoadingSpinner;
