import { DEMO_USERS } from '../data/mockUsers';
import { storageService } from './storageService';
import { apiRequest, hasAccessToken, setAccessToken } from './apiClient';

const AUTH_KEY = 'current_user';
const REGISTERED_USERS_KEY = 'registered_users';

export const authService = {
  getAllUsers() {
    const customUsers = storageService.get(REGISTERED_USERS_KEY, []);
    return [...DEMO_USERS, ...customUsers];
  },

  getCurrentUser() {
    return storageService.get(AUTH_KEY, null);
  },

  async restoreSession() {
    if (!hasAccessToken()) {
      storageService.remove(AUTH_KEY);
      return null;
    }
    try {
      const { user } = await apiRequest('/auth/me');
      storageService.set(AUTH_KEY, user);
      return user;
    } catch (error) {
      setAccessToken(null);
      storageService.remove(AUTH_KEY);
      throw error;
    }
  },

  async login(email, password) {
    const { user, token } = await apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setAccessToken(token);
    storageService.set(AUTH_KEY, user);
    return user;
  },

  switchRole(role) {
    const current = this.getCurrentUser();
    if (!current) return null;
    const updated = { ...current, role };
    storageService.set(AUTH_KEY, updated);
    return updated;
  },

  async register({ name, email, password, role }) {
    const { user, token } = await apiRequest('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password, role }),
    });
    setAccessToken(token);
    storageService.set(AUTH_KEY, user);
    return user;
  },

  logout() {
    setAccessToken(null);
    storageService.remove(AUTH_KEY);
  },

  async updateProfile(partial) {
    const { user } = await apiRequest('/auth/me', {
      method: 'PATCH',
      body: JSON.stringify(partial),
    });
    storageService.set(AUTH_KEY, user);
    return user;
  },
};
