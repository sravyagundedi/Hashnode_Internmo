import React, { useState } from 'react';
import { useNavigate, useLocation, Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import AuthForm from '../components/common/AuthForm';
import toast from 'react-hot-toast';

const Register = () => {
  const { register, status } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // If already authenticated, redirect to intended page or dashboard
  if (status === 'authenticated') {
    const destination = location.state?.from?.pathname || '/dashboard';
    return <Navigate to={destination} replace />;
  }

  const handleRegister = async ({ name, email, password }) => {
    setIsLoading(true);
    setErrorMessage('');
    try {
      const user = await register(name, email, password);
      toast.success(`Welcome to Hashnode, ${user.name}!`);
      const destination = location.state?.from?.pathname || '/dashboard';
      navigate(destination, { replace: true });
    } catch (err) {
      const msg = err.response?.data?.message || 'Registration failed. Please try again.';
      setErrorMessage(msg);
      toast.error(msg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="auth-page-container">
      <AuthForm
        type="register"
        onSubmit={handleRegister}
        isLoading={isLoading}
        errorMessage={errorMessage}
      />
    </div>
  );
};

export default Register;
