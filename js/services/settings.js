/**
 * Per-user settings, saved section by section on this device.
 * BACKEND TODO: /me/settings API.
 */
import { storage } from '../core/storage.js';

export const DEFAULT_SETTINGS = Object.freeze({
  notifications: { bookings: true, rides: true, approvals: true, payouts: true, promotions: false, inApp: true, sms: true, email: false },
  language: { language: 'en' },
  privacy: { profileVisible: true, shareTrips: true, analytics: false },
});

const key = (userId) => `settings:${userId}`;

export function getSettings(userId) {
  const saved = storage.get(key(userId), {}) || {};
  const out = {};
  const sections = new Set([...Object.keys(DEFAULT_SETTINGS), ...Object.keys(saved)]);
  sections.forEach((s) => { out[s] = { ...(DEFAULT_SETTINGS[s] || {}), ...(saved[s] || {}) }; });
  return out;
}

export async function saveSection(userId, section, data) {
  const saved = storage.get(key(userId), {}) || {};
  saved[section] = { ...(saved[section] || {}), ...data };
  storage.set(key(userId), saved);
  return saved[section];
}
