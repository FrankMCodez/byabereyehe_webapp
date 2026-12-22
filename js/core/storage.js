/**
 * Thin wrapper around localStorage: JSON values, a shared key prefix, and a
 * 'app:storage' event so other parts of the page (e.g. the header counters)
 * can react to changes. Fails quietly when storage is unavailable.
 */
import { APP } from '../config.js';

const key = (name) => APP.storagePrefix + name;

export const storage = {
  get(name, fallback = null) {
    try {
      const value = localStorage.getItem(key(name));
      return value === null ? fallback : JSON.parse(value);
    } catch {
      return fallback;
    }
  },

  set(name, value) {
    try {
      localStorage.setItem(key(name), JSON.stringify(value));
    } catch {
      /* storage full or blocked: keep working in memory */
    }
    window.dispatchEvent(new CustomEvent('app:storage', { detail: { name } }));
  },

  remove(name) {
    try { localStorage.removeItem(key(name)); } catch { /* ignore */ }
    window.dispatchEvent(new CustomEvent('app:storage', { detail: { name } }));
  },
};

/** Also fire 'app:storage' when another tab changes our data. */
window.addEventListener('storage', (event) => {
  if (event.key && event.key.startsWith(APP.storagePrefix)) {
    const name = event.key.slice(APP.storagePrefix.length);
    window.dispatchEvent(new CustomEvent('app:storage', { detail: { name } }));
  }
});
