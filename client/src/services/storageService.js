const PREFIX = 'dmsimlabs_v1_';

export const storageService = {
  get(key, fallback) {
    try {
      const raw = localStorage.getItem(`${PREFIX}${key}`);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(`${PREFIX}${key}`, JSON.stringify(value));
    } catch {
      // Ignore storage quota errors in demo mode
    }
  },
  remove(key) {
    try {
      localStorage.removeItem(`${PREFIX}${key}`);
    } catch {
      // Ignore
    }
  },
};
