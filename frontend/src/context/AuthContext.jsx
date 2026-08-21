'use client';

import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import apiClient from '@/lib/apiClient';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const pathname = usePathname();
    const router = useRouter();

    const checkAuth = useCallback(async () => {
        if (!document.cookie.split(';').some(c => c.trim().startsWith('isLoggedIn='))) {
            setUser(null);
            setLoading(false);
            return;
        }
        setLoading(true);
        try {
            const res = await apiClient.get('/auth/me');
            const userData = res.data?.user || res.data || null;
            setUser(userData);
        } catch (err) {
            setUser(null);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        checkAuth();
    }, [checkAuth]);

    // Protected routes guard
    useEffect(() => {
        if (!loading && !user) {
            const protectedRoutes = ['/profile', '/orders', '/wishlist', '/addresses', '/checkout'];
            if (protectedRoutes.some(route => pathname.startsWith(route))) {
                router.push('/login');
            }
        }
    }, [user, loading, pathname, router]);

    const login = async (email, password, rememberMe = false) => {
        try {
            const res = await apiClient.post('/auth/login', { email, password });
            setUser(res.data);
            if (pathname.startsWith('/login')) {
                router.push('/');
            }
            return res;
        } catch (error) {
            throw error;
        }
    };

    const register = async (name, email, password, mobile) => {
        try {
            const res = await apiClient.post('/auth/register', { name, email, password, mobile });
            if (res.data) {
                setUser(res.data);
            }
            return res;
        } catch (error) {
            throw error;
        }
    };

    const requestMobileOTP = async (mobile) => {
        return apiClient.post('/auth/mobile-login', { mobile });
    };

    const requestEmailOTP = async (email) => {
        return apiClient.post('/auth/email-login', { email });
    };

    const requestVerificationOTP = async () => {
        return apiClient.post('/auth/request-verification');
    };

    const verifyOTP = async (otpdata) => {
        try {
            const res = await apiClient.post('/auth/verify-otp', otpdata);
            setUser(res.data);
            router.push('/');
            return res;
        } catch (error) {
            throw error;
        }
    };

    const forgotPassword = async (email) => {
        return apiClient.post('/auth/forgot-password', { email });
    };

    const resetPassword = async (email, otp, newPassword) => {
        return apiClient.post('/auth/reset-password', { email, otp, newPassword });
    };

    const logout = async () => {
        try {
            await apiClient.post('/auth/logout');
        } catch { }
        setUser(null);
        router.push('/login');
    };

    const updateProfile = async (data) => {
        const response = await apiClient.put('/users/profile', data);
        setUser(response.data);
        return response;
    };

    const changePassword = async (data) => {
        return apiClient.put('/users/change-password', data);
    };

  const value = {
    user,
    loading,
    isAuthenticated: !!user,
    login,
    register,
    requestMobileOTP,
    requestEmailOTP,
    requestVerificationOTP,
    verifyOTP,
    forgotPassword,
    resetPassword,
    logout,
    updateProfile,
    changePassword,
    refreshUser: checkAuth,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

export default AuthContext;
