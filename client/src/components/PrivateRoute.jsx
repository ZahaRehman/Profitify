import { useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const PrivateRoute = ({ children, requiredRole }) => {
  const { isAuthenticated, loading, hasActiveSubscription, user } = useAuth();

  useEffect(() => {
    if (!loading && !isAuthenticated) {
      const timer = setTimeout(() => {
        window.dispatchEvent(new CustomEvent('auth:required'));
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [loading, isAuthenticated]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-alabaster dark:bg-dark-bg">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-alabaster dark:border-dark-border border-t-orange rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-dark-text-secondary">Loading...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // Admin access bypasses subscription check
  if (user?.role === 'ADMIN') {
    return children;
  }

  // Check required role if specified
  if (requiredRole && user?.role !== requiredRole) {
    return <Navigate to="/dashboard" replace />;
  }

  if (!hasActiveSubscription) {
    return <Navigate to="/subscription/required" replace />;
  }

  return children;
};

export default PrivateRoute;
