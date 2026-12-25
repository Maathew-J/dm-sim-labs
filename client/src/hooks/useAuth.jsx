import React, { createContext, useContext, useEffect, useState } from 'react';
import { authService } from '../services/authService';
import { useToast } from './useToast';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const { addToast } = useToast();

  useEffect(() => {
    let active = true;
    authService.restoreSession()
      .then((restoredUser) => {
        if (active) setUser(restoredUser);
      })
      .catch((error) => {
        if (active) addToast(`Could not restore your session: ${error.message}`, 'error');
      })
      .finally(() => {
        if (active) setAuthLoading(false);
      });
    return () => {
      active = false;
    };
  }, [addToast]);

  const login = async (email, password) => {
    const loggedIn = await authService.login(email, password);
    setUser(loggedIn);
    return loggedIn;
  };

  const switchRole = (role) => {
    const updated = authService.switchRole(role);
    setUser(updated);
    return updated;
  };

  const register = async (payload) => {
    const created = await authService.register(payload);
    setUser(created);
    return created;
  };

  const logout = () => {
    authService.logout();
    setUser(null);
  };

  const updateProfile = async (partial) => {
    const updated = await authService.updateProfile(partial);
    setUser(updated);
    return updated;
  };

  return (
    <AuthContext.Provider value={{ user, authLoading, login, switchRole, register, logout, updateProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
