/**
 * Display preferences: colour theme and season look.
 * Applied to <html data-theme data-season> instantly (no re-render, so open
 * forms keep their input). Roles live in services/auth.js.
 */
import { storage } from './storage.js';

export const THEMES = Object.freeze(['light', 'dark']);
export const SEASONS = Object.freeze(['normal', 'festive']);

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
