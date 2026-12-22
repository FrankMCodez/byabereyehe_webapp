/**
 * User preferences: colour theme, season look and (in development) the role.
 * Applies them to <html data-theme data-season> and notifies listeners.
 */
import { storage } from './storage.js';
import { ROLES, DEFAULT_ROLE } from './access.js';

const THEMES = ['light', 'dark'];
const SEASONS = ['normal', 'festive'];

export function getTheme() {
  const saved = storage.get('theme');
  return THEMES.includes(saved) ? saved : document.documentElement.getAttribute('data-theme') || 'dark';
}

export function setTheme(theme) {
  if (!THEMES.includes(theme)) return;
  storage.set('theme', theme);
  document.documentElement.setAttribute('data-theme', theme);
  window.dispatchEvent(new CustomEvent('app:preferences', { detail: { theme } }));
}

export function getSeason() {
  const saved = storage.get('season');
  return SEASONS.includes(saved) ? saved : 'festive';
}

export function setSeason(season) {
  if (!SEASONS.includes(season)) return;
  storage.set('season', season);
  document.documentElement.setAttribute('data-season', season);
  window.dispatchEvent(new CustomEvent('app:preferences', { detail: { season } }));
}

export function getRole() {
  const saved = storage.get('role');
  return ROLES.includes(saved) ? saved : DEFAULT_ROLE;
}

export function setRole(role) {
  if (!ROLES.includes(role)) return;
  storage.set('role', role);
  window.dispatchEvent(new CustomEvent('app:preferences', { detail: { role } }));
}
