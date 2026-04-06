import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import * as subscriptionService from '../services/subscription';

const AuthContext = createContext(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [subscriptionStatus, setSubscriptionStatus] = useState(null);
  const [hasActiveSubscription, setHasActiveSubscription] = useState(false);
  const checkSubscriptionStatus = useCallback(async () => {
    try {
      const [statusRes, verifyRes] = await Promise.all([
        subscriptionService.getSubscriptionStatus(),
        subscriptionService.verifySubscription()
      ]);

      const { subscription } = statusRes;
      const { is_active } = verifyRes;

      setSubscriptionStatus(subscription?.status || 'incomplete');
      setHasActiveSubscription(is_active);
    } catch (error) {
      setSubscriptionStatus('incomplete');
      setHasActiveSubscription(false);
    }
  }, []);

  useEffect(() => {
    const storedToken = localStorage.getItem('token');
    const storedUser = localStorage.getItem('user');

    const initAuth = async () => {
      if (storedToken && storedUser) {
        setToken(storedToken);
        setUser(JSON.parse(storedUser));
        setIsAuthenticated(true);
        await checkSubscriptionStatus();
      }
      setLoading(false);
    };

    initAuth();
  }, [checkSubscriptionStatus]);

  const logout = useCallback(() => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken(null);
    setUser(null);
    setIsAuthenticated(false);
    setSubscriptionStatus(null);
    setHasActiveSubscription(false);
  }, []);

  useEffect(() => {
    const handler = () => logout();
    window.addEventListener('auth:unauthorized', handler);
    return () => window.removeEventListener('auth:unauthorized', handler);
  }, [logout]);

  const register = async (name, email, password) => {
    try {
      const response = await api.post('/auth/register', {
        name,
        email,
        password
      });

      const { user: userData, token: authToken } = response.data.data;

      localStorage.setItem('token', authToken);
      localStorage.setItem('user', JSON.stringify(userData));

      setToken(authToken);
      setUser(userData);
      setIsAuthenticated(true);

      const { checkout_url } = await subscriptionService.createCheckoutSession();
      window.location.href = checkout_url;

      return { success: true, user: userData };
    } catch (error) {
      const message = error.response?.data?.message || 'Registration failed';
      return { success: false, error: message };
    }
  };

  const login = async (email, password) => {
    try {
      const response = await api.post('/auth/login', {
        email,
        password
      });

      const { user: userData, token: authToken } = response.data.data;

      localStorage.setItem('token', authToken);
      localStorage.setItem('user', JSON.stringify(userData));

      setToken(authToken);
      setUser(userData);
      setIsAuthenticated(true);

      await checkSubscriptionStatus();

      return { success: true, user: userData };
    } catch (error) {
      const message = error.response?.data?.message || 'Login failed';
      return { success: false, error: message };
    }
  };

  const value = {
    user,
    token,
    isAuthenticated,
    loading,
    subscriptionStatus,
    hasActiveSubscription,
    register,
    login,
    logout,
    checkSubscriptionStatus
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

