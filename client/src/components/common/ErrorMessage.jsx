import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';

const ErrorMessage = ({ message = 'Something went wrong', onRetry = null }) => {
  return (
    <div className="error-banner" role="alert">
      <div className="error-icon">
        <AlertCircle size={22} />
      </div>
      <div className="error-content">
        <p className="error-title">Error</p>
        <p className="error-text">{message}</p>
      </div>
      {onRetry && (
        <button onClick={onRetry} className="btn btn-secondary btn-sm" aria-label="Retry request">
          <RefreshCw size={14} className="icon-mr" />
          Retry
        </button>
      )}
    </div>
  );
};

export default ErrorMessage;
