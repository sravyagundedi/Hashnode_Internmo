import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, Lock, User, ArrowRight } from 'lucide-react';

const AuthForm = ({
  type = 'login', // 'login' | 'register'
  onSubmit,
  isLoading = false,
  errorMessage = ''
}) => {
  const isRegister = type === 'register';
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: ''
  });
  const [validationError, setValidationError] = useState('');

  const handleChange = (e) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
    setValidationError('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (isRegister && !formData.name.trim()) {
      setValidationError('Please enter your full name');
      return;
    }
    if (!formData.email.trim()) {
      setValidationError('Please enter your email address');
      return;
    }
    if (!formData.password) {
      setValidationError('Please enter your password');
      return;
    }
    if (isRegister && formData.password.length < 6) {
      setValidationError('Password must be at least 6 characters long');
      return;
    }

    onSubmit(formData);
  };

  return (
    <div className="auth-card">
      <div className="auth-header">
        <h2 className="auth-title">
          {isRegister ? 'Join the Hashnode Community' : 'Welcome back to Hashnode'}
        </h2>
        <p className="auth-subtitle">
          {isRegister
            ? 'Start writing, publishing and connecting with developers.'
            : 'Enter your credentials to access your blog and dashboard.'}
        </p>
      </div>

      {(validationError || errorMessage) && (
        <div className="auth-alert" role="alert">
          {validationError || errorMessage}
        </div>
      )}

      <form onSubmit={handleSubmit} className="auth-form" noValidate>
        {isRegister && (
          <div className="form-group">
            <label htmlFor="name" className="form-label">
              Full Name
            </label>
            <div className="input-with-icon">
              <User size={18} className="input-icon" />
              <input
                id="name"
                name="name"
                type="text"
                autoComplete="name"
                required
                placeholder="Jane Developer"
                value={formData.name}
                onChange={handleChange}
                className="form-input"
                disabled={isLoading}
              />
            </div>
          </div>
        )}

        <div className="form-group">
          <label htmlFor="email" className="form-label">
            Email Address
          </label>
          <div className="input-with-icon">
            <Mail size={18} className="input-icon" />
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              placeholder="jane@example.com"
              value={formData.email}
              onChange={handleChange}
              className="form-input"
              disabled={isLoading}
            />
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="password" className="form-label">
            Password
          </label>
          <div className="input-with-icon">
            <Lock size={18} className="input-icon" />
            <input
              id="password"
              name="password"
              type="password"
              autoComplete={isRegister ? 'new-password' : 'current-password'}
              required
              placeholder="••••••••"
              value={formData.password}
              onChange={handleChange}
              className="form-input"
              disabled={isLoading}
            />
          </div>
          {isRegister && (
            <span className="form-hint">At least 6 characters</span>
          )}
        </div>

        <button
          type="submit"
          className="btn btn-primary btn-block auth-submit-btn"
          disabled={isLoading}
        >
          {isLoading ? (
            'Processing...'
          ) : (
            <>
              {isRegister ? 'Create Account' : 'Log In'}
              <ArrowRight size={16} className="icon-ml" />
            </>
          )}
        </button>
      </form>

      <div className="auth-footer">
        {isRegister ? (
          <p>
            Already have an account?{' '}
            <Link to="/login" className="auth-link">
              Log in here
            </Link>
          </p>
        ) : (
          <p>
            Don't have an account yet?{' '}
            <Link to="/register" className="auth-link">
              Sign up for free
            </Link>
          </p>
        )}
      </div>
    </div>
  );
};

export default AuthForm;
